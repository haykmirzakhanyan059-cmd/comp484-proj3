const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");
const scoreList = document.querySelector("#score-list");
// This must be let because resetting will select a new paragraph.
let originText = document.querySelector("#origin-text p").textContent;

// Each score is a completed test's elapsed time in milliseconds.
let topScores = [];

let startT=null;
let elapsedT=0; 
let timer = null;
let isRuning=false;
let finished = false;

// Paragraphs available for each new test.
const paragraphs = [
    "Practice helps us improve. Take your time and focus on typing each word correctly.",
    "The morning sun filled the room. I opened my notebook and started planning my day.",
    "Learning to code takes patience. Small projects help us understand how the pieces work together.",
    "A quiet library is a great place to study. Find a comfortable seat and begin your next assignment.",
    "Working together brings new ideas. A good team listens carefully and learns from every challenge."
];

let errorCount = 0;
let previousText = "";

// Get the HTML displays so JavaScript can update their numbers.
const wpmDisplay = document.querySelector("#wpm");
const errorsDisplay = document.querySelector("#errors");

function start(){
    startT = Date.now() - elapsedT;
    timer = setInterval(update, 10);// Keep the interval ID separate from the elapsed time.
    isRuning=true;
}

function stop(){
    // Prevent the same completed attempt from being saved twice.
    if (finished) return;

    // Capture the final elapsed time and WPM before marking the test finished.
    update();

    clearInterval(timer);// Stop the interval using its ID.
    finished = true;
    testArea.readOnly = true;

    // Save only successfully completed tests.
    saveScore();
}

function reset() {
    // Stop the running timer before clearing its values.
    clearInterval(timer);
    timer = null;

    startT = null;
    elapsedT = 0;
    isRuning = false;
    finished = false;

    // Clear and unlock the textarea for another attempt.
    testArea.readOnly = false;
    testArea.value = "";
    testArea.style.color = "black";

    // Restore the timer and the original grey border.
    theTimer.textContent = "00:00:00";
    testWrapper.style.borderColor = "grey";

    // Clear the previous attempt's performance metrics.
    errorCount = 0;
    previousText = "";
    errorsDisplay.textContent = "0";
    wpmDisplay.textContent = "0";

    // Display a random paragraph for the new attempt.
    randomizeText();

    testArea.focus();
}

function update(){
  
    if (finished) return;

    const currentT=Date.now();
    elapsedT=currentT-startT;

    let mins = Math.floor(elapsedT / (1000 * 60)); //1000 is 1 sec
    let secs = Math.floor((elapsedT / 1000) % 60); //not over 60 secs in minute
    let milis = Math.floor((elapsedT % 1000) / 10); //to not get over 1000 miliseconds in the area

    mins = String(mins).padStart(2,"0");// Adding leading zero to numbers 9 or below (purely for aesthetics):
    secs = String(secs).padStart(2,"0");
    milis = String(milis).padStart(2,"0");

    theTimer.textContent = `${mins}:${secs}:${milis}`;

    // Refresh WPM while the timer runs, even when the user pauses typing.
    updateWPM();
}

testArea.addEventListener("input", function (){
    if (finished) return;

    // Start the timer on the first input.
    if (startT === null && testArea.value.length > 0) {
        start();
    }

    // Check the text after every change.
    const typedText = testArea.value;
    // Check newly entered characters after every input change.
    countErrors(typedText);

    // Keep the letters black; show feedback through the wrapper border.
    testArea.style.color = "black";

    if (typedText.length === 0) {
        // No text entered.
        testWrapper.style.borderColor = "grey";
    } else if (originText.startsWith(typedText)) {
        // Everything typed so far matches the beginning of the paragraph.
        testWrapper.style.borderColor = "blue";
    } else {
        // At least one character does not match.
        testWrapper.style.borderColor = "orangered";
    }

    // Stop when the entire text matches exactly.
    if (startT !== null && typedText === originText) {
        // The entire paragraph matches, so show success and stop.
        testWrapper.style.borderColor = "green";
        stop();
    }

})

function randomizeText() {
    // Choose a random position in the paragraphs array.
    const randomIndex = Math.floor(Math.random() * paragraphs.length);

    // Update both the comparison text and the paragraph shown on screen.
    originText = paragraphs[randomIndex];
    document.querySelector("#origin-text p").textContent = originText;
}

function updateWPM() {
    const totalSeconds = elapsedT / 1000;
    let wpm = 0;

    // A standard typing "word" is five characters, including spaces.
    // Check the time first to avoid dividing by zero.
    if (totalSeconds > 0) {
        wpm = (testArea.value.length / 5) / (totalSeconds / 60);
    }

    wpmDisplay.textContent = Math.round(wpm);
}

function countErrors(typedText) {
    // Find where the current text begins to differ from the previous input.
    let first = 0;

    while (
        first < previousText.length &&
        first < typedText.length &&
        previousText[first] === typedText[first]
    ) {
        first++;
    }

    // Ignore unchanged characters at the end.
    // This also supports replacing selected text or editing in the middle.
    let oldEnd = previousText.length;
    let newEnd = typedText.length;

    while (
        oldEnd > first &&
        newEnd > first &&
        previousText[oldEnd - 1] === typedText[newEnd - 1]
    ) {
        oldEnd--;
        newEnd--;
    }

    // Count only newly inserted or replaced characters that are incorrect.
    // Deleting a character does not add an error.
    for (let i = first; i < newEnd; i++) {
        if (typedText[i] !== originText[i]) {
            errorCount++;
        }
    }

    // Remember this input for the next comparison.
    previousText = typedText;
    errorsDisplay.textContent = errorCount;
}

// Choose a paragraph when the page first opens, too.
randomizeText();

function loadScores() {
    try {
        // Convert the saved JSON string back into an array.
        // If there are no saved scores yet, use an empty array.
        const saved = JSON.parse(localStorage.getItem("typingScores") || "[]");

        // Keep only valid times, sorted from fastest to slowest.
        if (Array.isArray(saved)) {
            topScores = saved
                .filter(time => Number.isFinite(time) && time > 0)
                .sort((a, b) => a - b)
                .slice(0, 3);
        }
    } catch {
        // The test can still work if storage is blocked or contains bad data.
        topScores = [];
    }

    displayScores();
}

function saveScore() {
    // Add the completed test's time to the existing scores.
    topScores.push(elapsedT);

    // Lower times are faster. Keep only the first three.
    topScores.sort((a, b) => a - b);
    topScores = topScores.slice(0, 3);

    try {
        // localStorage stores strings, so convert the array into JSON.
        localStorage.setItem("typingScores", JSON.stringify(topScores));
    } catch {
        // Keep showing scores for this visit even if saving is unavailable.
        console.warn("Scores could not be saved to browser storage.");
    }

    displayScores();
}

function displayScores() {
    // Clear the old list before rebuilding it.
    scoreList.innerHTML = "";

    if (topScores.length === 0) {
        const item = document.createElement("li");
        item.textContent = "Complete a test to save your first score.";
        scoreList.appendChild(item);
        return;
    }

    topScores.forEach(function (time) {
        // Format each saved time just like the main timer.
        const mins = String(Math.floor(time / 60000)).padStart(2, "0");
        const secs = String(Math.floor(time / 1000) % 60).padStart(2, "0");
        const hundredths = String(Math.floor(time / 10) % 100).padStart(2, "0");

        const item = document.createElement("li");
        item.textContent = `${mins}:${secs}:${hundredths}`;
        scoreList.appendChild(item);
    });
}

// Restore and display previous scores when the page opens.
loadScores();