// 캔버스 설정
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// 캔버스 크기 설정
canvas.width = 800;
canvas.height = 600;

// 플레이어 설정
const player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    size: 30,
    speed: 5,
    color: '#FFD93D'
};

// 괴물 설정
const monster = {
    x: 100,
    y: 100,
    size: 20,
    baseSpeed: 1,
    speed: 1,
    maxSpeed: 2,
    color: '#87CEEB',
    targetFood: null
};

// 음식 목록
const foods = [];
const foodTypes = [
    { emoji: '🍕', points: 10, bad: false },
    { emoji: '🍔', points: 15, bad: false },
    { emoji: '🍟', points: 5, bad: false },
    { emoji: '🍩', points: 8, bad: false },
    { emoji: '🍣', points: 20, bad: false },
    { emoji: '🍜', points: 12, bad: false },
    { emoji: '🍰', points: 18, bad: false },
    { emoji: '🍎', points: 7, bad: false },
    { emoji: '🍗', points: 14, bad: false },
    { emoji: '🌮', points: 11, bad: false },
    { emoji: '☕', points: -5, bad: true },
    { emoji: '🥩', points: -5, bad: true },
    { emoji: '🥬', points: -5, bad: true }
];

// 게임 상태
const gameState = {
    isRunning: false,
    score: 0,
    lastTime: 0,
    foodSpawnTimer: 0,
    foodSpawnInterval: 100,
    gameOver: false,
    victory: false,
    round: 1,
    maxRound: 10,
    roundClear: false,
    started: false,
    controlMode: 'touch' // 'touch' 또는 'joystick'
};

// 조이스틱 설정
const joystick = {
    active: false,
    dx: 0,
    dy: 0,
    radius: 60
};

// HTML 조이스틱 요소
const joystickContainer = document.getElementById('joystick-container');
const joystickBase = document.getElementById('joystick-base');
const joystickStick = document.getElementById('joystick-stick');

// 좋은 음식과 나쁜 음식 분리
const goodFoods = foodTypes.filter(f => !f.bad);
const badFoods = foodTypes.filter(f => f.bad);

// 음식 생성
function spawnFood() {
    // 6% 확률로 나쁜 음식, 94% 확률로 좋은 음식
    let foodType;
    if (Math.random() < 0.06) {
        foodType = badFoods[Math.floor(Math.random() * badFoods.length)];
    } else {
        foodType = goodFoods[Math.floor(Math.random() * goodFoods.length)];
    }
    const food = {
        x: Math.random() * (canvas.width - 40) + 20,
        y: Math.random() * (canvas.height - 40) + 20,
        size: 25,
        ...foodType
    };
    foods.push(food);
}

// 초기 음식 생성
function initFoods() {
    for (let i = 0; i < 10; i++) {
        spawnFood();
    }
}

// 충돌 감지
function checkCollision(player, food) {
    const dx = player.x - food.x;
    const dy = player.y - food.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < player.size / 2 + food.size / 2;
}

// 게임 초기화
function init() {
    gameState.isRunning = true;
    gameState.gameOver = false;
    gameState.victory = false;
    gameState.roundClear = false;
    gameState.score = 0;
    gameState.round = 1;
    gameState.lastTime = performance.now();
    foods.length = 0;

    // 플레이어 초기화
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    player.size = 30;

    // 괴물 초기화
    monster.x = 100;
    monster.y = 100;
    monster.size = 20;
    monster.speed = monster.baseSpeed;

    initFoods();
    gameLoop();
}

// 다음 라운드 시작
function nextRound() {
    gameState.round++;
    gameState.roundClear = false;
    gameState.isRunning = true;
    gameState.lastTime = performance.now();
    foods.length = 0;

    // 플레이어 초기화
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    player.size = 30;

    // 괴물 초기화 - 라운드가 올라갈수록 빨라짐
    monster.x = 100;
    monster.y = 100;
    monster.size = 20;
    monster.speed = monster.baseSpeed + (gameState.round - 1) * 0.3;
    monster.maxSpeed = 2 + (gameState.round - 1) * 0.3;

    initFoods();
    gameLoop();
}

// 게임 재시작
function restartGame() {
    if (gameState.gameOver || gameState.victory) {
        init();
        updateJoystickVisibility();
    } else if (gameState.roundClear) {
        nextRound();
        updateJoystickVisibility();
    }
}

// 게임 업데이트
function update(deltaTime) {
    // 키보드로 플레이어 이동
    if (keys['ArrowUp'] || keys['KeyW']) {
        player.y -= player.speed;
    }
    if (keys['ArrowDown'] || keys['KeyS']) {
        player.y += player.speed;
    }
    if (keys['ArrowLeft'] || keys['KeyA']) {
        player.x -= player.speed;
    }
    if (keys['ArrowRight'] || keys['KeyD']) {
        player.x += player.speed;
    }

    // 터치로 플레이어 이동 (터치한 곳으로 이동)
    if (gameState.controlMode === 'touch' && touch.active) {
        const dx = touch.targetX - player.x;
        const dy = touch.targetY - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 5) {
            player.x += (dx / dist) * player.speed;
            player.y += (dy / dist) * player.speed;
        } else {
            // 목표 지점에 도착하면 터치 비활성화
            touch.active = false;
        }
    }

    // 조이스틱으로 플레이어 이동
    if (gameState.controlMode === 'joystick' && joystick.active) {
        const dist = Math.sqrt(joystick.dx * joystick.dx + joystick.dy * joystick.dy);

        if (dist > 5) {
            player.x += (joystick.dx / joystick.radius) * player.speed;
            player.y += (joystick.dy / joystick.radius) * player.speed;
        }
    }

    // 화면 경계 처리
    player.x = Math.max(player.size / 2, Math.min(canvas.width - player.size / 2, player.x));
    player.y = Math.max(player.size / 2, Math.min(canvas.height - player.size / 2, player.y));

    // 음식 충돌 체크
    for (let i = foods.length - 1; i >= 0; i--) {
        if (checkCollision(player, foods[i])) {
            gameState.score += foods[i].points;
            // 나쁜 음식이면 크기 감소, 좋은 음식이면 크기 증가
            if (foods[i].bad) {
                player.size = Math.max(15, player.size - 3);
            } else {
                player.size += 1;
            }
            foods.splice(i, 1);
        }
    }

    // 음식 자동 생성
    gameState.foodSpawnTimer += deltaTime;
    if (gameState.foodSpawnTimer >= gameState.foodSpawnInterval) {
        gameState.foodSpawnTimer = 0;
        if (foods.length < 30) {
            spawnFood();
        }
    }

    // 괴물 AI - 가장 가까운 음식 찾기
    if (foods.length > 0) {
        let closestFood = null;
        let closestDist = Infinity;
        foods.forEach(food => {
            const dx = monster.x - food.x;
            const dy = monster.y - food.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < closestDist) {
                closestDist = dist;
                closestFood = food;
            }
        });
        monster.targetFood = closestFood;
    }

    // 괴물 이동 (목표 음식 방향으로)
    if (monster.targetFood) {
        const dx = monster.targetFood.x - monster.x;
        const dy = monster.targetFood.y - monster.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
            monster.x += (dx / dist) * monster.speed;
            monster.y += (dy / dist) * monster.speed;
        }
    }

    // 괴물 화면 경계 처리
    monster.x = Math.max(monster.size / 2, Math.min(canvas.width - monster.size / 2, monster.x));
    monster.y = Math.max(monster.size / 2, Math.min(canvas.height - monster.size / 2, monster.y));

    // 괴물이 음식 먹기
    for (let i = foods.length - 1; i >= 0; i--) {
        if (checkCollision(monster, foods[i])) {
            // 나쁜 음식이면 크기 감소, 좋은 음식이면 크기 증가
            if (foods[i].bad) {
                monster.size = Math.max(10, monster.size - 3);
            } else {
                monster.size += 0.5;
                // 좋은 음식을 먹을 때만 속도 증가
                monster.speed = Math.min(monster.speed + 0.1, monster.maxSpeed);
            }
            foods.splice(i, 1);
        }
    }

    // 플레이어와 괴물 충돌 체크
    if (checkCollision(player, monster)) {
        // 충돌하면 플레이어 크기 감소
        if (player.size > 15) {
            player.size -= 3;
        }
        // 충돌 후 괴물을 랜덤 위치로 이동
        monster.x = Math.random() * (canvas.width - 100) + 50;
        monster.y = Math.random() * (canvas.height - 100) + 50;
    }

    // 게임 오버 체크 - 괴물이 플레이어보다 3배 이상 크면 게임 오버
    if (monster.size >= player.size * 3) {
        gameState.gameOver = true;
        gameState.isRunning = false;
        updateJoystickVisibility();
    }

    // 라운드 클리어 체크 - 플레이어가 괴물보다 2배 이상 크거나 화면의 반(300) 이상이면 라운드 클리어
    if (player.size >= monster.size * 2 || player.size >= canvas.height / 2) {
        if (gameState.round >= gameState.maxRound) {
            // 10라운드 클리어 시 최종 승리
            gameState.victory = true;
        } else {
            // 다음 라운드로
            gameState.roundClear = true;
        }
        gameState.isRunning = false;
        updateJoystickVisibility();
    }
}

// 괴물 그리기 (남자아이)
function drawMonster() {
    const s = monster.size / 20; // 크기 비율

    // 머리 (얼굴)
    ctx.fillStyle = '#FFDAB9';
    ctx.beginPath();
    ctx.arc(monster.x, monster.y, monster.size / 2, 0, Math.PI * 2);
    ctx.fill();

    // 머리카락 (짧은 머리)
    ctx.fillStyle = '#4A3728';
    ctx.beginPath();
    ctx.arc(monster.x, monster.y - 3 * s, monster.size / 2 + 2, Math.PI, 2 * Math.PI);
    ctx.fill();
    // 앞머리
    ctx.beginPath();
    ctx.moveTo(monster.x - 8 * s, monster.y - 5 * s);
    ctx.lineTo(monster.x - 3 * s, monster.y - 2 * s);
    ctx.lineTo(monster.x + 3 * s, monster.y - 3 * s);
    ctx.lineTo(monster.x + 7 * s, monster.y - 5 * s);
    ctx.lineTo(monster.x + 10 * s, monster.y - 8 * s);
    ctx.lineTo(monster.x - 10 * s, monster.y - 8 * s);
    ctx.closePath();
    ctx.fill();

    // 눈 (흰자)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(monster.x - 5 * s, monster.y - 2 * s, 4 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(monster.x + 5 * s, monster.y - 2 * s, 4 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 눈동자
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(monster.x - 5 * s, monster.y - 2 * s, 2 * s, 0, Math.PI * 2);
    ctx.arc(monster.x + 5 * s, monster.y - 2 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();

    // 눈썹 (약간 찡그린 표정)
    ctx.strokeStyle = '#4A3728';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(monster.x - 8 * s, monster.y - 6 * s);
    ctx.lineTo(monster.x - 3 * s, monster.y - 5 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(monster.x + 3 * s, monster.y - 5 * s);
    ctx.lineTo(monster.x + 8 * s, monster.y - 6 * s);
    ctx.stroke();

    // 입 (웃는 입)
    ctx.strokeStyle = '#D2691E';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(monster.x, monster.y + 4 * s, 4 * s, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // 볼 터치 (홍조)
    ctx.fillStyle = 'rgba(255, 150, 150, 0.5)';
    ctx.beginPath();
    ctx.ellipse(monster.x - 9 * s, monster.y + 2 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(monster.x + 9 * s, monster.y + 2 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
}

// 플레이어 그리기 (여자아이)
function drawPlayer() {
    const s = player.size / 30; // 크기 비율

    // 긴 머리카락 (풀어헤친 머리 - 뒤쪽 먼저)
    ctx.fillStyle = '#8B4513';
    // 뒤쪽 머리카락 (넓게 퍼진 형태)
    ctx.beginPath();
    ctx.moveTo(player.x - 18 * s, player.y - 5 * s);
    ctx.quadraticCurveTo(player.x - 22 * s, player.y + 15 * s, player.x - 15 * s, player.y + 25 * s);
    ctx.quadraticCurveTo(player.x - 8 * s, player.y + 30 * s, player.x, player.y + 28 * s);
    ctx.quadraticCurveTo(player.x + 8 * s, player.y + 30 * s, player.x + 15 * s, player.y + 25 * s);
    ctx.quadraticCurveTo(player.x + 22 * s, player.y + 15 * s, player.x + 18 * s, player.y - 5 * s);
    ctx.closePath();
    ctx.fill();

    // 머리 (얼굴)
    ctx.fillStyle = '#FFE4C4';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.size / 2, 0, Math.PI * 2);
    ctx.fill();

    // 옆머리카락 (얼굴 양옆으로 내려오는 머리)
    ctx.fillStyle = '#8B4513';
    // 왼쪽 옆머리
    ctx.beginPath();
    ctx.moveTo(player.x - 14 * s, player.y - 8 * s);
    ctx.quadraticCurveTo(player.x - 18 * s, player.y + 5 * s, player.x - 12 * s, player.y + 15 * s);
    ctx.quadraticCurveTo(player.x - 8 * s, player.y + 10 * s, player.x - 10 * s, player.y - 2 * s);
    ctx.closePath();
    ctx.fill();
    // 오른쪽 옆머리
    ctx.beginPath();
    ctx.moveTo(player.x + 14 * s, player.y - 8 * s);
    ctx.quadraticCurveTo(player.x + 18 * s, player.y + 5 * s, player.x + 12 * s, player.y + 15 * s);
    ctx.quadraticCurveTo(player.x + 8 * s, player.y + 10 * s, player.x + 10 * s, player.y - 2 * s);
    ctx.closePath();
    ctx.fill();

    // 윗머리
    ctx.beginPath();
    ctx.arc(player.x, player.y - 3 * s, player.size / 2 + 3, Math.PI, 2 * Math.PI);
    ctx.fill();

    // 앞머리 (자연스러운 앞머리)
    ctx.beginPath();
    ctx.moveTo(player.x - 14 * s, player.y - 10 * s);
    ctx.quadraticCurveTo(player.x - 8 * s, player.y - 3 * s, player.x - 4 * s, player.y - 6 * s);
    ctx.quadraticCurveTo(player.x, player.y - 2 * s, player.x + 4 * s, player.y - 6 * s);
    ctx.quadraticCurveTo(player.x + 8 * s, player.y - 3 * s, player.x + 14 * s, player.y - 10 * s);
    ctx.lineTo(player.x + 16 * s, player.y - 14 * s);
    ctx.lineTo(player.x - 16 * s, player.y - 14 * s);
    ctx.closePath();
    ctx.fill();

    // 눈 (흰자)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(player.x - 6 * s, player.y - 2 * s, 5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(player.x + 6 * s, player.y - 2 * s, 5 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 눈동자
    ctx.fillStyle = '#4169E1';
    ctx.beginPath();
    ctx.arc(player.x - 6 * s, player.y - 2 * s, 3 * s, 0, Math.PI * 2);
    ctx.arc(player.x + 6 * s, player.y - 2 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();

    // 눈 반짝임
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(player.x - 7 * s, player.y - 3 * s, 1.5 * s, 0, Math.PI * 2);
    ctx.arc(player.x + 5 * s, player.y - 3 * s, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // 속눈썹
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(player.x - 10 * s, player.y - 5 * s);
    ctx.lineTo(player.x - 2 * s, player.y - 6 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(player.x + 2 * s, player.y - 6 * s);
    ctx.lineTo(player.x + 10 * s, player.y - 5 * s);
    ctx.stroke();

    // 볼 터치 (홍조)
    ctx.fillStyle = 'rgba(255, 150, 180, 0.5)';
    ctx.beginPath();
    ctx.ellipse(player.x - 10 * s, player.y + 3 * s, 4 * s, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(player.x + 10 * s, player.y + 3 * s, 4 * s, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 입 (귀여운 웃는 입)
    ctx.strokeStyle = '#E75480';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(player.x, player.y + 6 * s, 4 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
}

// 시작 화면 그리기
function drawStartScreen() {
    // 배경
    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 게임 타이틀
    ctx.fillStyle = '#FFD93D';
    ctx.font = 'bold 60px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('안경점 게임(?)', canvas.width / 2, canvas.height / 2 - 120);

    // 설명
    ctx.fillStyle = '#fff';
    ctx.font = '20px Arial';
    ctx.fillText('음식을 먹고 오빠보다 커져라!', canvas.width / 2, canvas.height / 2 - 60);

    // 조작 모드 선택 버튼
    const modeBtnWidth = 120;
    const modeBtnHeight = 45;
    const modeBtnY = canvas.height / 2 - 10;
    const touchBtnX = canvas.width / 2 - modeBtnWidth - 10;
    const joystickBtnX = canvas.width / 2 + 10;

    // 터치 버튼
    ctx.fillStyle = gameState.controlMode === 'touch' ? '#3498DB' : '#555';
    ctx.beginPath();
    ctx.roundRect(touchBtnX, modeBtnY, modeBtnWidth, modeBtnHeight, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('터치', touchBtnX + modeBtnWidth / 2, modeBtnY + modeBtnHeight / 2);

    // 조이스틱 버튼
    ctx.fillStyle = gameState.controlMode === 'joystick' ? '#3498DB' : '#555';
    ctx.beginPath();
    ctx.roundRect(joystickBtnX, modeBtnY, modeBtnWidth, modeBtnHeight, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('조이스틱', joystickBtnX + modeBtnWidth / 2, modeBtnY + modeBtnHeight / 2);

    // Start 버튼
    const btnWidth = 200;
    const btnHeight = 60;
    const btnX = canvas.width / 2 - btnWidth / 2;
    const btnY = canvas.height / 2 + 60;

    // 버튼 배경
    ctx.fillStyle = '#2ECC71';
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 10);
    ctx.fill();

    // 버튼 텍스트
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px Arial';
    ctx.fillText('Start', canvas.width / 2, btnY + btnHeight / 2);

    // 버튼 영역 저장 (클릭 감지용)
    gameState.startButton = {
        x: btnX,
        y: btnY,
        width: btnWidth,
        height: btnHeight
    };
    gameState.touchModeButton = {
        x: touchBtnX,
        y: modeBtnY,
        width: modeBtnWidth,
        height: modeBtnHeight
    };
    gameState.joystickModeButton = {
        x: joystickBtnX,
        y: modeBtnY,
        width: modeBtnWidth,
        height: modeBtnHeight
    };
}

// 게임 렌더링
function render() {
    // 시작 화면
    if (!gameState.started) {
        drawStartScreen();
        return;
    }

    // 화면 클리어
    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 음식 그리기
    ctx.font = '30px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    foods.forEach(food => {
        ctx.fillText(food.emoji, food.x, food.y);
    });

    // 괴물 그리기
    drawMonster();

    // 플레이어 그리기
    drawPlayer();

    // 게임 오버 화면
    if (gameState.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#E74C3C';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('게임 오버!', canvas.width / 2, canvas.height / 2 - 50);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 32px Arial';
        ctx.fillText(`최종 점수: ${gameState.score}`, canvas.width / 2, canvas.height / 2 + 10);

        ctx.font = '20px Arial';
        ctx.fillText('다시 시작하려면 화면을 터치하거나 Enter를 누르세요', canvas.width / 2, canvas.height / 2 + 60);
        return;
    }

    // 라운드 클리어 화면
    if (gameState.roundClear) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#3498DB';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`라운드 ${gameState.round} 클리어!`, canvas.width / 2, canvas.height / 2 - 50);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 32px Arial';
        ctx.fillText(`현재 점수: ${gameState.score}`, canvas.width / 2, canvas.height / 2 + 10);

        ctx.font = '20px Arial';
        ctx.fillText('다음 라운드로 가려면 화면을 터치하거나 Enter를 누르세요', canvas.width / 2, canvas.height / 2 + 60);
        return;
    }

    // 최종 승리 화면
    if (gameState.victory) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#2ECC71';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('축하합니다! 전체 클리어!', canvas.width / 2, canvas.height / 2 - 50);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 32px Arial';
        ctx.fillText(`최종 점수: ${gameState.score}`, canvas.width / 2, canvas.height / 2 + 10);

        ctx.font = '20px Arial';
        ctx.fillText('다시 시작하려면 화면을 터치하거나 Enter를 누르세요', canvas.width / 2, canvas.height / 2 + 60);
        return;
    }

    // 점수 표시
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`점수: ${gameState.score}`, 20, 20);

    // 크기 표시
    ctx.font = '18px Arial';
    ctx.fillText(`내 크기: ${player.size}`, 20, 50);
    ctx.fillText(`괴물 크기: ${Math.floor(monster.size)}`, 20, 75);

    // 라운드 표시
    ctx.textAlign = 'right';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`라운드 ${gameState.round} / ${gameState.maxRound}`, canvas.width - 20, 20);
}

// 게임 루프
function gameLoop(currentTime = 0) {
    const deltaTime = currentTime - gameState.lastTime;
    gameState.lastTime = currentTime;

    if (!gameState.gameOver && !gameState.victory && !gameState.roundClear) {
        update(deltaTime);
    }
    render();

    if (gameState.isRunning || gameState.gameOver || gameState.victory || gameState.roundClear) {
        requestAnimationFrame(gameLoop);
    }
}

// 키보드 입력 처리
const keys = {};

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    e.preventDefault();

    // 시작 화면에서 Enter로 게임 시작
    if (e.code === 'Enter' && !gameState.started) {
        startGame();
        return;
    }

    // Enter로 재시작/다음 라운드
    if (e.code === 'Enter' && (gameState.gameOver || gameState.victory || gameState.roundClear)) {
        restartGame();
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// 터치 입력 처리
const touch = {
    active: false,
    targetX: 0,
    targetY: 0
};

// 터치 좌표를 캔버스 좌표로 변환
function getTouchCanvasPosition(touchEvent) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
        x: (touchEvent.clientX - rect.left) * scaleX,
        y: (touchEvent.clientY - rect.top) * scaleY
    };
}

// 버튼 클릭 체크
function checkButton(btn, x, y) {
    if (!btn) return false;
    return x >= btn.x && x <= btn.x + btn.width && y >= btn.y && y <= btn.y + btn.height;
}

// 시작 버튼 클릭 체크
function checkStartButton(x, y) {
    return checkButton(gameState.startButton, x, y);
}

// 모드 버튼 클릭 체크
function checkModeButtons(x, y) {
    if (checkButton(gameState.touchModeButton, x, y)) {
        gameState.controlMode = 'touch';
        return true;
    }
    if (checkButton(gameState.joystickModeButton, x, y)) {
        gameState.controlMode = 'joystick';
        return true;
    }
    return false;
}

// 조이스틱 표시/숨기기
function updateJoystickVisibility() {
    if (gameState.controlMode === 'joystick' && gameState.started && !gameState.gameOver && !gameState.victory && !gameState.roundClear) {
        joystickContainer.style.display = 'block';
    } else {
        joystickContainer.style.display = 'none';
    }
}

// 게임 시작 (Start 버튼 클릭 시)
function startGame() {
    gameState.started = true;
    updateJoystickVisibility();
    init();
}

// 터치 시작
function handleTouchStart(e) {
    e.preventDefault();

    const touchEvent = e.touches[0];
    const pos = getTouchCanvasPosition(touchEvent);

    // 시작 화면에서 버튼 터치
    if (!gameState.started) {
        // 모드 버튼 체크
        if (checkModeButtons(pos.x, pos.y)) {
            return;
        }
        // Start 버튼 체크
        if (checkStartButton(pos.x, pos.y)) {
            startGame();
        }
        return;
    }

    // 게임 오버, 승리 또는 라운드 클리어 상태에서 터치하면 재시작/다음 라운드
    if (gameState.gameOver || gameState.victory || gameState.roundClear) {
        restartGame();
        return;
    }

    // 터치 모드만 캔버스에서 처리
    if (gameState.controlMode === 'touch') {
        touch.active = true;
        touch.targetX = pos.x;
        touch.targetY = pos.y;
    }
}

// 터치 이동
function handleTouchMove(e) {
    e.preventDefault();

    const touchEvent = e.touches[0];
    const pos = getTouchCanvasPosition(touchEvent);

    if (gameState.controlMode === 'touch' && touch.active) {
        touch.targetX = pos.x;
        touch.targetY = pos.y;
    }
}

// 터치 종료
function handleTouchEnd(e) {
    e.preventDefault();
    touch.active = false;
}

// HTML 조이스틱 이벤트 처리
function handleJoystickStart(e) {
    e.preventDefault();
    e.stopPropagation();
    joystick.active = true;

    const touch = e.touches ? e.touches[0] : e;
    updateJoystickStick(touch);
}

function handleJoystickMove(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!joystick.active) return;

    const touch = e.touches ? e.touches[0] : e;
    updateJoystickStick(touch);
}

function handleJoystickEnd(e) {
    e.preventDefault();
    e.stopPropagation();
    joystick.active = false;
    joystick.dx = 0;
    joystick.dy = 0;
    joystickStick.style.transform = 'translate(0, 0)';
}

function updateJoystickStick(touch) {
    const rect = joystickBase.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = touch.clientX - centerX;
    let dy = touch.clientY - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = rect.width / 2 - 25;

    if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
    }

    joystick.dx = dx;
    joystick.dy = dy;
    joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;
}

// 조이스틱 이벤트 등록
joystickBase.addEventListener('touchstart', handleJoystickStart, { passive: false });
joystickBase.addEventListener('touchmove', handleJoystickMove, { passive: false });
joystickBase.addEventListener('touchend', handleJoystickEnd, { passive: false });
joystickBase.addEventListener('touchcancel', handleJoystickEnd, { passive: false });

// 터치 이벤트 등록
document.addEventListener('touchstart', handleTouchStart, { passive: false });
document.addEventListener('touchmove', handleTouchMove, { passive: false });
document.addEventListener('touchend', handleTouchEnd, { passive: false });
document.addEventListener('touchcancel', handleTouchEnd, { passive: false });

// 화면 크기에 맞게 캔버스 조정
function resizeCanvas() {
    const container = document.getElementById('game-container');
    const maxWidth = container.clientWidth - 20;
    const maxHeight = container.clientHeight - 20;

    const ratio = Math.min(maxWidth / 800, maxHeight / 600);

    if (ratio < 1) {
        canvas.style.width = (800 * ratio) + 'px';
        canvas.style.height = (600 * ratio) + 'px';
    } else {
        canvas.style.width = '800px';
        canvas.style.height = '600px';
    }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// 마우스 클릭으로도 버튼 클릭 가능
canvas.addEventListener('click', (e) => {
    if (!gameState.started) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;

        // 모드 버튼 체크
        if (checkModeButtons(x, y)) {
            return;
        }
        // Start 버튼 체크
        if (checkStartButton(x, y)) {
            startGame();
        }
    }
});

// 시작 화면 표시
function showStartScreen() {
    requestAnimationFrame(function loop() {
        if (!gameState.started) {
            drawStartScreen();
            requestAnimationFrame(loop);
        }
    });
}

showStartScreen();
