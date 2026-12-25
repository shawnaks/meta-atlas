import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { TABS } from '../tabsConfig.js';
import TabIcon from './TabIcon.jsx';

export default function Footer({ totals, onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="shell footer-top">
        <div className="footer-brand">
          <p className="footer-big">Meta Atlas</p>
          <p className="footer-line">
            A field guide to the tells of GeoGuessr. Built for studying, browsing and comparing the clues that give a
            place away.
          </p>
          <a className="btn btn-lime" href="#home" onClick={() => onNavigate?.('home')}>
            Back to basecamp <ArrowUp size={16} />
          </a>
        </div>
        <div className="footer-cols">
          <div>
            <p className="footer-head">The field tabs</p>
            <ul className="footer-links">
              {TABS.filter((t) => t.id !== 'home').map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} onClick={() => onNavigate?.(t.id)}>
                    <TabIcon name={t.icon} size={16} /> {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="footer-head">Source material</p>
            <ul className="footer-links">
              <li>
                <a href="https://www.plonkit.net/guide" target="_blank" rel="noreferrer">
                  Plonk It guide index <ArrowUpRight size={14} />
                </a>
              </li>
              <li>
                <a href="https://www.plonkit.net/beginners-guide" target="_blank" rel="noreferrer">
                  Beginner’s Guide to GeoGuessr <ArrowUpRight size={14} />
                </a>
              </li>
              <li>
                <a href="https://www.plonkit.net/maps" target="_blank" rel="noreferrer">
                  Plonk It Map Directory <ArrowUpRight size={14} />
                </a>
              </li>
              <li>
                <a href="https://www.geoguessr.com" target="_blank" rel="noreferrer">
                  GeoGuessr <ArrowUpRight size={14} />
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="shell footer-bottom">
        <p>
          {totals.guides} guide pages read · {totals.specimens.toLocaleString()} specimens indexed · last guide update{' '}
          {totals.updatedLabel}. Guide text and photographs belong to Plonk It’s contributors and the original
          photographers. Meta Atlas is an independent, non-commercial study companion and is not affiliated with Plonk It
          or GeoGuessr.
        </p>
        <span className="footer-mono">Field edition · Vol. 01</span>
      </div>
    </footer>
  );
}
