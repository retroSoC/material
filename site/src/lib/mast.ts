const head = document.querySelector<HTMLElement>('.head')!;
const mobile = matchMedia('(max-width: 900px)');
const menu = head.querySelector<HTMLButtonElement>('.menu-toggle')!;
const explore = head.querySelector<HTMLButtonElement>('.explore-toggle')!;
const nav = head.querySelector('nav')!;
const picker = head.querySelector<HTMLDetailsElement>('.language-picker')!;
const toggle = picker.querySelector<HTMLElement>('.language-toggle')!;
const options = [...picker.querySelectorAll<HTMLAnchorElement>('a.language')];
const control = () => mobile.matches ? menu : explore;
function close(restore = false) {
  menu.setAttribute('aria-expanded', 'false');
  explore.setAttribute('aria-expanded', 'false');
  if (restore) control().focus();
}
for (const button of [menu, explore]) {
  button.addEventListener('click', () => {
    picker.open = false;
    const open = button.getAttribute('aria-expanded') === 'true';
    close();
    if (!open) button.setAttribute('aria-expanded', 'true');
  });
}
picker.addEventListener('toggle', () => { if (picker.open) close(); });
picker.addEventListener('keydown', event => {
  if (event.key === 'Escape' && picker.open) {
    event.preventDefault();
    picker.open = false;
    toggle.focus();
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  picker.open = true;
  const current = options.findIndex(link => link === document.activeElement);
  const last = options.length - 1;
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? last :
    event.key === 'ArrowDown' ? (current + 1) % options.length : current <= 0 ? last : current - 1;
  options[index].focus();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && control().getAttribute('aria-expanded') === 'true') {
    event.preventDefault();
    close(true);
  }
});
function outside(event: Event) {
  if (event.target instanceof Node && !picker.contains(event.target)) picker.open = false;
  if (event.target instanceof Node && !nav.contains(event.target) && !menu.contains(event.target)) close();
}
document.addEventListener('click', outside);
document.addEventListener('focusin', outside);
mobile.addEventListener('change', () => {
  const active = document.activeElement;
  picker.open = false;
  if (picker.contains(active)) toggle.focus();
  close(active === menu || (active instanceof HTMLElement && nav.contains(active) && !active.offsetWidth));
});
window.addEventListener('pageshow', () => { picker.open = false; close(); });
head.dataset.ready = '';
