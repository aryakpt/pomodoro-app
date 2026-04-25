// State Management
let workDuration = 25 * 60;
let breakDuration = 5 * 60;
let timeLeft = workDuration;
let timerId = null;
let isWorkSession = true;

// DOM Elements
const timeDisplay = document.getElementById('time');
const statusDisplay = document.getElementById('status');
const progressBar = document.getElementById('progress-bar');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const focusInput = document.getElementById('focus-input');
const breakInput = document.getElementById('break-input');
const applySettingsBtn = document.getElementById('apply-settings');
const presetButtons = document.querySelectorAll('.preset-btn');

// Progress Ring Configuration
const radius = progressBar.r.baseVal.value;
const circumference = radius * 2 * Math.PI;

progressBar.style.strokeDasharray = `${circumference} ${circumference}`;
progressBar.style.strokeDashoffset = 0;

function setProgress(percent) {
  const offset = circumference - (percent / 100) * circumference;
  progressBar.style.strokeDashoffset = offset;
}

// Audio Alert (Web Audio API)
function playBeep() {
  try {
    const audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      440,
      audioContext.currentTime + 0.5
    );

    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      audioContext.currentTime + 0.5
    );

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.5);
  } catch (e) {
    console.error('Audio playback failed:', e);
  }
}

// Notifications
function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission !== 'granted') {
    Notification.requestPermission();
  }
}

function sendNotification(message) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Pomodoro Timer', {
      body: message,
      icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⏱️</text></svg>',
    });
  }
}

// Timer Logic
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateUI() {
  const formatted = formatTime(timeLeft);
  timeDisplay.textContent = formatted;
  document.title = `${formatted} | ${isWorkSession ? 'Focus' : 'Break'}`;

  const totalDuration = isWorkSession ? workDuration : breakDuration;
  const percentage = (timeLeft / totalDuration) * 100;
  setProgress(percentage);
}

function switchSession() {
  isWorkSession = !isWorkSession;
  timeLeft = isWorkSession ? workDuration : breakDuration;
  statusDisplay.textContent = isWorkSession ? 'Work Session' : 'Break Time';
  progressBar.style.stroke = isWorkSession ? '#ff4757' : '#00d2ff';
  // progressBar.style.filter = `drop-shadow(0 0 12px ${isWorkSession ? '#ff4757' : '#00d2ff'})`;

  const message = isWorkSession
    ? 'Time to get back to work!'
    : 'Time for a break!';
  sendNotification(message);
  playBeep();
  updateUI();
}

function startTimer() {
  if (timerId) return;

  requestNotificationPermission();

  startBtn.disabled = true;
  pauseBtn.disabled = false;

  timerId = setInterval(() => {
    timeLeft--;
    updateUI();

    if (timeLeft <= 0) {
      clearInterval(timerId);
      timerId = null;
      switchSession();
      startTimer(); // Auto-start next session
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerId);
  timerId = null;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
}

function resetTimer() {
  pauseTimer();
  isWorkSession = true;
  timeLeft = workDuration;
  statusDisplay.textContent = 'Work Session';
  progressBar.style.stroke = '#ff4757';
  updateUI();
}

// New Features Logic
function applyPreset(minutes) {
  workDuration = minutes * 60;
  focusInput.value = minutes;
  resetTimer();
}

function applyCustomSettings() {
  const focusVal = parseInt(focusInput.value);
  const breakVal = parseInt(breakInput.value);

  if (isNaN(focusVal) || focusVal < 1)
    return alert('Focus duration must be at least 1 minute.');
  if (isNaN(breakVal) || breakVal < 1)
    return alert('Break duration must be at least 1 minute.');

  workDuration = focusVal * 60;
  breakDuration = breakVal * 60;
  resetTimer();
}

// Event Listeners
startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);

applySettingsBtn.addEventListener('click', applyCustomSettings);

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mins = parseInt(btn.getAttribute('data-time'));
    applyPreset(mins);
  });
});

// Initialize
updateUI();
