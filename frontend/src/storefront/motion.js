import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function mountStoreMotion(root) {
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const action = root.querySelector('[data-hero-action]');
    if (action) gsap.from(action, { y: 8, opacity: .88, duration: .38, ease: 'power2.out' });
    root.querySelectorAll('[data-store-reveal]').forEach(element => {
      gsap.from(element, {
        y: 12, opacity: .9, duration: .42, ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 94%', once: true },
      });
    });
  }, root);
  return () => media.revert();
}

export function mountDialogMotion(dialog) {
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from(dialog, { y: 9, opacity: .89, duration: .22, ease: 'power2.out', clearProps: 'transform,opacity' });
  });
  return () => media.revert();
}

