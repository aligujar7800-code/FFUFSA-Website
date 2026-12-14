import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import './ProductDetail.css';

function SalesPreview() {
  const trend = 'M0 118 L38 106 72 110 108 68 140 84 176 72 210 89 250 43 282 56 310 36 345 48 384 14';
  return (
    <>
      <strong>Rs. 248,500</strong>
      <svg viewBox="0 0 400 150" role="img" aria-label="Example weekly sales trend">
        <defs>
          <linearGradient id="sales-fill" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".38" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 60, 100, 140].map(y => <path key={y} stroke="#ffffff18" strokeDasharray="4 5" d={`M0 ${y}h400`} />)}
        <path d={`${trend} V150 H0Z`} fill="url(#sales-fill)" />
        <path className="preview-trend" d={trend} pathLength="1" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" fill="none" />
        <circle cx="384" cy="14" r="11" fill="currentColor" opacity=".2" />
        <circle cx="384" cy="14" r="5" fill="currentColor" />
      </svg>
      <div className="preview-axis">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => <span key={day}>{day}</span>)}</div>
    </>
  );
}

function KitchenPreview() {
  return (
    <>
      <strong>3 open tickets</strong>
      {[
        ['#104', 'Table 04', 'Ready', '08:12'],
        ['#105', 'Delivery', 'Preparing', '04:36'],
        ['#106', 'Takeaway', 'Queued', '00:52'],
      ].map(([id, channel, status, time], index) => (
        <div key={id} className="preview-ticket" style={{ animationDelay: `${index * 120}ms` }}>
          <b>{id}</b> {channel} <span>{status}</span> <time>{time}</time>
        </div>
      ))}
    </>
  );
}

function ExpiryPreview() {
  return (
    <div className="preview-expiry">
      <div>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {[0, 1, 2].map(i => (
            <circle key={i} cx="60" cy="60" r="50" fill="none" pathLength="100"
              stroke="currentColor" strokeOpacity={1 - i * .3} strokeWidth="10"
              strokeDasharray={['14 86','31 69','48 52'][i]} strokeDashoffset={[0,-16,-50][i]} />
          ))}
        </svg>
        <strong>24</strong> batches
      </div>
      <ul>
        <li>0–30 days <b>4</b></li>
        <li>31–60 days <b>8</b></li>
        <li>61–90 days <b>12</b></li>
      </ul>
    </div>
  );
}

function LoomPreview() {
  return (
    <>
      <strong>88% average</strong>
      <div className="preview-looms">
        {[84, 96, 78, 93, 88, 89].map((value, i) => (
          <div key={i}>
            <div style={{ height: `${value}%`, animationDelay: `${i * 60}ms` }}>{value}%</div>
            L0{i + 1}
          </div>
        ))}
      </div>
    </>
  );
}

const previews = {
  storedude: { color: '#91ceff', title: 'Weekly sales', Chart: SalesPreview, stats: [['Transactions', '732'], ['Branches', '03']] },
  nextchef: { color: '#ffb681', title: 'Kitchen display', Chart: KitchenPreview, stats: [['Orders today', '68'], ['Avg. prep time', '12 min']] },
  pharma: { color: '#6ee7cf', title: 'Upcoming expiries', Chart: ExpiryPreview, stats: [['Total batches', '416'], ['Next expiry', '8 days']] },
  weaving: { color: '#baadff', title: 'Loom efficiency', Chart: LoomPreview, stats: [['Shift', 'Morning'], ['Running looms', '06']] },
};

export default function ProductDetail({ product, action, catalogSearch }) {
  const { color, title, Chart, stats } = previews[product.id];
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${product.name} | FFUFSA`;
    return () => { document.title = previousTitle; };
  }, [product]);

  return (
    <main className="product-detail" style={{ '--tone': color }}>
      <div className="portal-shell">
        <Link className="detail-back" to={{ pathname: '/products', search: catalogSearch }} replace>
          ← All products
        </Link>
        <section className="detail-hero">
          <div>
            <span className="detail-label">{product.category}</span>
            <h1>{product.shortName} <span className="portal-editorial">{product.name.slice(product.shortName.length).trim()}</span></h1>
            <p>{product.intro}</p>
            <div className="detail-price">
              <b>${product.priceUsd}</b> / month <span>≈ Rs. {product.approxPkr.toLocaleString('en-US')}</span>
            </div>
            <div className="detail-actions">
              {action}
              <a href="#included" className="portal-btn">Explore features ↓</a>
            </div>
          </div>
          <figure className="detail-preview">
            <figcaption>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5" />
              </svg>
              {product.shortName}
              <small>Sample data</small>
            </figcaption>
            <div className="preview-body">
              <span className="detail-label">{title}</span>
              <Chart />
            </div>
            <dl>{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </figure>
        </section>
        <div className="catalog-rule" aria-hidden="true" />
        <section className="detail-section" id="included">
          <h2>How it <span className="portal-editorial">works</span></h2>
          <div>
            {product.workflows.map(([label, description], index) => (
              <details key={label} open={index === 0}>
                <summary><span>0{index + 1}</span>{label}</summary>
                <p>{description}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="detail-section">
          <div>
            <h2>Cloud <span className="portal-editorial">plan</span></h2>
            <p>${product.priceUsd} per month · {product.shortName}</p>
            {product.offlineNote && <p>{product.offlineNote}</p>}
            <div className="detail-actions">{action}<a href="/contact">Contact us ↗</a></div>
          </div>
          <ul>{product.highlights.map(feature => <li key={feature}>{feature}</li>)}</ul>
        </section>
      </div>
    </main>
  );
}
