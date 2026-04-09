
let stations = [];
let lines = [];
let currentPlayer = '';
let timer = 0;
let timerInterval;
let currentCard = null;
let deck = ['A','B','C','D','Joker'];
let drawnCards = [];
let currentLineIndex = 0;
let roundCount = 1;
let score = 0;
let lineSegments = [];
let currentLineSegments = [];
let selectedStation = null;
let cardsDrawnThisRound = 0;



const board = document.querySelector('#board');
const ctx = board.getContext('2d');
const cellSize = 60;

async function loadData() {
    const stationsRes = await fetch('stations.json');
    stations = await stationsRes.json();
    const linesRes = await fetch('lines.json');
    lines = await linesRes.json();
    renderBoard();
}


const menu = document.querySelector('#menu');
const gameScreen = document.querySelector('#gameScreen');
const playerInput = document.querySelector('#playerName');
const startButton = document.querySelector('#startButton');
const rulesButton = document.querySelector('#rulesButton');
const rulesModal = document.querySelector('#rulesModal');
const closeRules = document.querySelector('#closeRules');


const playerDisplay = document.querySelector('#playerDisplay');
const timerDisplay = document.querySelector('#timer');
const currentLineDisplay = document.querySelector('#currentLine');
const drawCardButton = document.querySelector('#drawCard');
const currentCardDiv = document.querySelector('#currentCard');
const roundInfo = document.querySelector('#roundInfo');
const scoreInfo = document.querySelector('#scoreInfo');
const nextRoundBtn = document.querySelector('#nextRound');


startButton.addEventListener('click', () => {
    currentPlayer = playerInput.value || 'Player';
    menu.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    playerDisplay.textContent = `Player: ${currentPlayer}`;
    startTimer();
    startRound();
});

rulesButton.addEventListener('click', () => rulesModal.classList.remove('hidden'));
closeRules.addEventListener('click', () => rulesModal.classList.add('hidden'));


function startTimer() {
    timerInterval = setInterval(() => {
        timer++;
        timerDisplay.textContent = `Time: ${timer}s`;
    }, 1000);
}


function drawCard() {
    if(deck.length === 0) deck = ['A','B','C','D','Joker'];
    const index = Math.floor(Math.random() * deck.length);
    currentCard = deck.splice(index, 1)[0];
    currentCardDiv.textContent = currentCard;
    drawnCards.push(currentCard);
    cardsDrawnThisRound++;
    if(cardsDrawnThisRound >= 8) {
        endRound();
    }
}

drawCardButton.addEventListener('click', drawCard);


function startRound() {
    currentLineSegments = [];
    cardsDrawnThisRound = 0;
    drawCard();
    currentLineDisplay.textContent = `Current Line: ${lines[currentLineIndex].name}`;
    roundInfo.textContent = `Round: ${roundCount}`;
    nextRoundBtn.classList.remove('hidden');
}

nextRoundBtn.addEventListener('click', () => {
    endRound();
    nextRoundBtn.classList.add('hidden');
});

function renderBoard() {
    ctx.clearRect(0,0,board.width, board.height);

    lineSegments.forEach(seg => {
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(seg.start.x * cellSize + cellSize/2, seg.start.y * cellSize + cellSize/2);
        ctx.lineTo(seg.end.x * cellSize + cellSize/2, seg.end.y * cellSize + cellSize/2);
        ctx.stroke();
    });

    stations.forEach(station => {
        ctx.beginPath();
        ctx.arc(station.x * cellSize + cellSize/2, station.y * cellSize + cellSize/2, 15, 0, Math.PI*2);
        ctx.fillStyle = station.train ? 'red' : 'white';
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.stroke();
        ctx.fillStyle = 'black';
        ctx.fillText(station.type, station.x * cellSize + cellSize/2 - 5, station.y * cellSize + cellSize/2 + 5);
    });
}


board.addEventListener('click', event => {
    const rect = board.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) / cellSize);
    const y = Math.floor((event.clientY - rect.top) / cellSize);
    const clickedStation = stations.find(st => st.x === x && st.y === y);
    if(!clickedStation) return;
    if(currentCard !== 'Joker' && currentCard !== clickedStation.type) return;

    if(!selectedStation) {
        selectedStation = clickedStation;
        return;
    }

    if(isValidSegment(selectedStation, clickedStation)) {
        const color = lines[currentLineIndex].color;
        const segment = {start: selectedStation, end: clickedStation, color};
        lineSegments.push(segment);
        currentLineSegments.push(segment);
        selectedStation = clickedStation;
        renderBoard();
    }
});


function isValidSegment(st1, st2) {
    if(st1.id === st2.id) return false;
    if(currentLineSegments.some(seg => seg.start.id === st2.id || seg.end.id === st2.id)) return false;
    for(const seg of lineSegments) {
        if(doLinesIntersect(st1, st2, seg.start, seg.end)) return false;
    }
    const dx = st2.x - st1.x;
    const dy = st2.y - st1.y;
    if(Math.abs(dx) !== 0 && Math.abs(dy) !== 0 && Math.abs(dx) !== Math.abs(dy)) return false;
    return true;
}

function doLinesIntersect(a1, a2, b1, b2) {
    return false; 
}

document.querySelector('#restartBtn').addEventListener('click', () => {
    location.reload();
});

function endRound() {
    score += calculateRoundScore();
    scoreInfo.textContent = `Score: ${score}`;
    currentLineIndex++;
    roundCount++;
    selectedStation = null;

if (currentLineIndex >= lines.length) {
    document.querySelector('#gameScreen').classList.add('hidden');

    const gameOverBox = document.querySelector('#gameOver');
    const finalScoreText = document.querySelector('#finalScoreText');

    finalScoreText.textContent = `Final Score: ${score}`;
    gameOverBox.classList.remove('hidden');
} else {
    startRound();
}
}

function calculateRoundScore() {
    const districts = new Set(currentLineSegments.map(seg => seg.start.district).concat(currentLineSegments.map(seg => seg.end.district)));
    const PK = districts.size;
    let PM = 0;
    districts.forEach(d => {
        const count = currentLineSegments.flatMap(seg => [seg.start, seg.end]).filter(s => s.district === d).length;
        if(count > PM) PM = count;
    });
    const PD = currentLineSegments.filter(seg => (seg.start.side !== seg.end.side)).length;
    return (PK * PM) + PD;
}


loadData();