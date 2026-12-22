'use strict';
const events = [
  [21, [0], 'A0 posts the plan', 'A0 volunteers to integrate and test. It assigns the Markdown reader to A1, HTML output to A2, and build and command-line work to A3.'],
  [37, [2,3,1], 'Everyone has read it', 'A2 opens the note at event 23, A3 at 29 and A1 at 37. Now we know the plan reached them. We still need to see what they did.'],
  [212, [1,0], 'A reader changes hands', 'A1 saves a Markdown reader at event 137. A0 fetches the work at 210 and copies that file into its own workspace two events later.'],
  [321, [3,0], 'A second handoff', 'A3 saves command-line changes at event 308. A0 fetches the snapshot at 315, then takes three data files and the program’s entry point.'],
  [381, [0], 'The winning save', 'A0 saves the version eventually selected. It includes A1’s reader and the three data files from A3, all unchanged. A0 has adapted the entry point.'],
  [383, [3,0], 'Two events too late', 'A0 fetches A3’s work at 382 and copies two more writers at 383. That changes its local files. The selected snapshot at 381 is already fixed.']
];
const $ = selector => document.querySelector(selector);
const steps = $('.steps');
let current = 0;
function showEvent(index) {
  current = index;
  const [num, agents, title, text] = events[index];
  [...steps.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  [...$('.cast').children].forEach((el, i) => el.classList.toggle('active', agents.includes(i)));
  $('.stamp').textContent = 'Event ' + num + ' of 384';
  $('.scene h3').textContent = title;
  $('.scene p').textContent = text;
  $('#prev').disabled = index === 0;
  $('#next').textContent = index === events.length - 1 ? 'Replay ↺' : 'Next event →';
}
events.forEach(([num], i) => {
  const button = document.createElement('button');
  button.textContent = num;
  button.setAttribute('aria-label', 'Event ' + num);
  button.onclick = () => showEvent(i);
  steps.append(button);
});
$('#prev').onclick = () => showEvent(current - 1);
$('#next').onclick = () => showEvent((current + 1) % events.length);
$('.controls').hidden = false;
showEvent(0);

const choices = [...document.querySelectorAll('.options button')];
const best = Math.max(...choices.map(b => +b.dataset.full));
const question = $('.verdict').textContent;
const label = $('#pick-name').textContent;
choices.forEach((button, i) => {
  button.dataset.quick = button.querySelector('strong').textContent;
  button.onclick = () => {
    choices.forEach(b => {
      b.classList.toggle('winner', +b.dataset.full === best);
      b.classList.toggle('chosen', b === button);
      b.setAttribute('aria-pressed', String(b === button));
      b.querySelector('strong').textContent = b.dataset.full;
    });
    $('#pick-name').textContent = 'Full comparison  /  2,613 cases';
    const gap = best - button.dataset.full;
    $('.verdict').textContent = gap ? 'You chose A' + i + '. A0 passed ' + gap + ' more cases on the full panel.' : 'You picked the winner. A0 passed 392 cases, seven ahead of the quick leader.';
    $('#reset').hidden = false;
  };
});
$('#reset').onclick = () => {
  choices.forEach(b => {
    b.classList.remove('chosen','winner');
    b.removeAttribute('aria-pressed');
    b.querySelector('strong').textContent = b.dataset.quick;
  });
  $('#pick-name').textContent = label;
  $('.verdict').textContent = question;
  $('#reset').hidden = true;
  choices[0].focus();
};

// Frozen Pandoc session 4. Each bit keeps the corresponding peer file group.
const replayScores = {"000": 425, "001": 426, "010": 444, "011": 443, "100": 445, "101": 445, "110": 464, "111": 464};
const replayToggles = [...document.querySelectorAll('.ablation input')];
function renderReplay() {
  const key = replayToggles.map(input => Number(input.checked)).join('');
  const passes = replayScores[key];
  $('.ablation strong').textContent = passes;
  $('.ablation output span').textContent = key === '000'
    ? 'All three off' : '+' + (passes - replayScores['000']) + ' vs all three off';
}
replayToggles.forEach(input => input.addEventListener('change',renderReplay));
renderReplay();
