import React, { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { BUSINESS_PRODUCTS } from '../data/productsCatalog';
import mark from './loaderMark';
import './ProductLoader.css';

function LoaderScreen({ label, initial }) {
  const dialog = useRef(null);
  const [intro] = useState(initial);
  const [done, setDone] = useState(false);

  useLayoutEffect(() => {
    if (done) return;
    const screen = dialog.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => setDone(true);
    if (motion.matches || !screen.showModal) {
      finish();
      return;
    }
    screen.showModal();
    motion.addEventListener('change', finish);
    // Release the page even if animation events are disabled or interrupted.
    const fallback = window.setTimeout(finish, intro ? 6000 : 2100);
    return () => {
      window.clearTimeout(fallback);
      motion.removeEventListener('change', finish);
      screen.close();
    };
  }, [done, intro]);

  if (done) return null;
  return (
    <dialog
      ref={dialog}
      className={`product-loader ${intro ? 'loader-intro' : 'loader-sweep'}`}
      aria-label={`Loading ${label}`}
      onCancel={() => setDone(true)}
      onAnimationStart={event => {
        if (event.animationName === 'loader-fade' && event.target === event.currentTarget) {
          event.currentTarget.classList.add('revealing');
        }
      }}
      onAnimationEnd={event => {
        if (event.animationName === 'loader-belt') event.currentTarget.classList.add('revealing');
        if (event.target === event.currentTarget) setDone(true);
      }}
    >
      {!intro && Array.from({ length: 10 }, (_, i) => (
        <div className="loader-belt" key={i} style={{ '--index': i }} />
      ))}
      <div className="loader-frame" aria-hidden="true">
        {['tl', 'tr', 'br', 'bl'].map((corner, index) => (
          <i key={corner} className={corner} style={{ '--index': index }} />
        ))}
        {intro ? (
          <>
            <div className="loader-panel" />
            <svg viewBox="0 0 200 200" className="loader-outline">
              <rect x="1" y="1" width="198" height="198" rx="2" pathLength="1" />
            </svg>
            {mark.map((path, i) => (
              <svg key={i} viewBox="-79.5 -31.4 662 640" className={`loader-part part-${i}`}>
                <path d={path} fill="none" stroke="#aaa" strokeWidth="1.5" />
                <path className="loader-fill" d={path} fill="#434343" />
              </svg>
            ))}
          </>
        ) : <span>{label}</span>}
      </div>
      {intro && (
        <>
          <div className="loader-words" aria-hidden="true">
            <span>Inspire</span><span>Innovate</span><span>Impact</span>
          </div>
          <div className="loader-counter" aria-hidden="true">
            <span>01</span><span>01234567890</span><span>01234567890</span>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function ProductLoader() {
  const { pathname } = useLocation();
  const match = useMatch('/products/:productId?');
  const initialPage = useRef(true);
  useLayoutEffect(() => { initialPage.current = false; }, []);
  if (!match) return null;
  const { productId } = match.params;
  const item = BUSINESS_PRODUCTS.find(product => product.id === productId);
  if (productId && !item) return null;
  return <LoaderScreen key={pathname} label={item?.shortName || 'Products'} initial={initialPage.current} />;
}
