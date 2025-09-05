
const codesContainer = document.getElementById('codes');
const scannedCountEl = document.getElementById('scannedCount');
const progressFill = document.getElementById('progressFill');
const messageEl = document.getElementById('message');
const startScannerBtn = document.getElementById('startScanner');
const stopScannerBtn = document.getElementById('stopScanner');
const resetBtn = document.getElementById('resetScanner');
const videoEl = document.getElementById('video');

// Generuj 500 kodów ODYS0001 - ODYS0500
const codes = Array.from({ length: 500 }, (_, i) => `ODYS${String(i + 1).padStart(4, '0')}`);

// Przechowywanie zeskanowanych kodów
let scanned = new Set(JSON.parse(localStorage.getItem('scannedCodes') || '[]'));

// Renderowanie kodów
function renderCodes() {
    codesContainer.innerHTML = '';
    codes.forEach(code => {
        const card = document.createElement('div');
        card.className = 'card' + (scanned.has(code) ? ' scanned' : '');

        const canvas = document.createElement('canvas');
        canvas.dataset.code = code;

        card.appendChild(canvas);
        const text = document.createElement('div');
        text.className = 'code-text';
        text.textContent = code;
        card.appendChild(text);

        codesContainer.appendChild(card);

        // Renderuj kod kreskowy
        try {
            bwipjs.toCanvas(canvas, {
                bcid: 'code128',
                text: code,
                scale: 2,
                height: 10,
                includetext: true,
            });
        } catch (e) {
            console.error('Błąd generowania kodu', e);
        }
    });
    updateProgress();
}

// Aktualizacja paska postępu
function updateProgress() {
    scannedCountEl.textContent = scanned.size;
    const percentage = (scanned.size / codes.length) * 100;
    progressFill.style.width = percentage + '%';
}

// Obsługa skanowania
let stream = null;
let barcodeDetector = null;

async function startScanner() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        videoEl.srcObject = stream;
        videoEl.classList.remove('hidden');
        startScannerBtn.disabled = true;
        stopScannerBtn.disabled = false;

        if ('BarcodeDetector' in window) {
            barcodeDetector = new BarcodeDetector({ formats: ['code_128', 'qr_code'] });
            scanLoop();
        } else {
            messageEl.textContent = 'Twoja przeglądarka nie obsługuje BarcodeDetector.';
            messageEl.style.color = 'red';
        }
    } catch (err) {
        alert('Błąd uruchamiania kamery: ' + err.message);
    }
}

async function scanLoop() {
    if (!barcodeDetector || !videoEl.srcObject) return;

    try {
        const barcodes = await barcodeDetector.detect(videoEl);
        if (barcodes.length > 0) {
            barcodes.forEach(barcode => handleDetectedCode(barcode.rawValue));
        }
    } catch (err) {
        console.error('Błąd skanowania:', err);
    }

    requestAnimationFrame(scanLoop);
}

function handleDetectedCode(code) {
    if (!codes.includes(code)) {
        messageEl.textContent = `Kod ${code} nie znajduje się na liście.`;
        messageEl.style.color = 'red';
        return;
    }
    if (scanned.has(code)) {
        messageEl.textContent = `BŁĄD! Kod ${code} został już zeskanowany.`;
        messageEl.style.color = 'red';
        return;
    }
    scanned.add(code);
    localStorage.setItem('scannedCodes', JSON.stringify([...scanned]));
    messageEl.textContent = `Sukces! Kod ${code} zeskanowany.`;
    messageEl.style.color = 'green';
    renderCodes();
}

function stopScanner() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    videoEl.classList.add('hidden');
    startScannerBtn.disabled = false;
    stopScannerBtn.disabled = true;
}

// Resetowanie zeskanowanych kodów
function resetScanner() {
    if (confirm('Czy na pewno chcesz zresetować wszystkie zeskanowane kody?')) {
        scanned.clear();
        localStorage.removeItem('scannedCodes');
        messageEl.textContent = 'Wszystkie zeskanowane kody zostały zresetowane.';
        messageEl.style.color = 'blue';
        renderCodes();
    }
}

startScannerBtn.addEventListener('click', startScanner);
stopScannerBtn.addEventListener('click', stopScanner);
resetBtn.addEventListener('click', resetScanner);

renderCodes();
