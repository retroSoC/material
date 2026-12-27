const head = document.querySelector<HTMLElement>('.head')!;
const mobile = matchMedia('(max-width: 900px)');
const menu = head.querySelector<HTMLButtonElement>('.menu-toggle')!;
const explore = head.querySelector<HTMLButtonElement>('.explore-toggle')!;
const nav = head.querySelector('nav')!;
const control = () => mobile.matches ? menu : explore;
function close(restore = false) {
  menu.setAttribute('aria-expanded', 'false');
  explore.setAttribute('aria-expanded', 'false');
  if (restore) control().focus();
}
for (const button of [menu, explore]) {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    close();
    if (!open) button.setAttribute('aria-expanded', 'true');
  });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && control().getAttribute('aria-expanded') === 'true') {
    event.preventDefault();
    close(true);
  }
});
function outside(event: Event) {
  if (event.target instanceof Node && !nav.contains(event.target) && !menu.contains(event.target)) close();
}
document.addEventListener('click', outside);
document.addEventListener('focusin', outside);
mobile.addEventListener('change', () => {
  const active = document.activeElement;
  close(active === menu || (active instanceof HTMLElement && nav.contains(active) && !active.offsetWidth));
});
window.addEventListener('pageshow', () => close());
head.dataset.ready = '';
