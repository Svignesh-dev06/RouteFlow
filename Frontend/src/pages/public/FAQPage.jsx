import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FAQS } from '../../data/faqs';
import informationImage from '../../services/infromation.avif';

const ALL_TOPICS = 'All topics';

export default function FAQPage() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState(ALL_TOPICS);
  const categories = [...new Set(FAQS.map((faq) => faq.category))];
  const normalizedSearch = search.trim().toLowerCase();
  const visibleFaqs = FAQS.filter((faq) => {
    const matchesCategory = activeCategory === ALL_TOPICS || faq.category === activeCategory;
    const searchableText = `${faq.q} ${faq.a} ${faq.category} ${faq.keywords.join(' ')}`.toLowerCase();
    return matchesCategory && (!normalizedSearch || searchableText.includes(normalizedSearch));
  });

  return (
    <div className="faq-page">
      <header className="faq-page-hero">
        <img className="faq-page-hero-image" src={informationImage} alt="" />
        <div className="container">
          <div className="faq-page-hero-content">
            <span className="faq-page-eyebrow"><i className="bi bi-life-preserver" /> RouteFlow help center</span>
            <h1>How can we help?</h1>
            <p>Find clear answers about bookings, shipment tracking, provider onboarding, and your account.</p>
            <label className="faq-search">
              <i className="bi bi-search" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search questions or topics"
                aria-label="Search frequently asked questions"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Clear FAQ search">
                  <i className="bi bi-x-lg" />
                </button>
              )}
            </label>
            <div className="faq-page-highlights" aria-label="Popular help topics">
              <span><i className="bi bi-box-seam" /> Booking &amp; shipping</span>
              <span><i className="bi bi-geo-alt" /> Shipment tracking</span>
              <span><i className="bi bi-building-check" /> Provider onboarding</span>
            </div>
          </div>
        </div>
      </header>

      <main className="container faq-page-content">
        <nav className="faq-category-list" aria-label="Filter FAQs by topic">
          {[ALL_TOPICS, ...categories].map((category) => (
            <button
              type="button"
              className={`faq-category-chip${activeCategory === category ? ' active' : ''}`}
              key={category}
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
            >
              {category}
            </button>
          ))}
        </nav>

        <p className="faq-result-count" role="status">
          {visibleFaqs.length} {visibleFaqs.length === 1 ? 'answer' : 'answers'}
          {normalizedSearch ? ` for “${search.trim()}”` : ''}
        </p>

        {visibleFaqs.length ? (
          <div className="faq-answer-list">
            {visibleFaqs.map((faq) => (
              <details className="faq-answer-card" key={faq.id}>
                <summary>
                  <span>{faq.q}</span>
                  <i className="bi bi-plus-lg" aria-hidden="true" />
                </summary>
                <div className="faq-answer-body">{faq.a}</div>
              </details>
            ))}
          </div>
        ) : (
          <div className="faq-empty-state">
            <i className="bi bi-search" aria-hidden="true" />
            <h2>No matching answers</h2>
            <p>Try a different search or choose another topic.</p>
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => { setSearch(''); setActiveCategory(ALL_TOPICS); }}
            >
              Show all FAQs
            </button>
          </div>
        )}

        <section className="faq-contact-card">
          <div>
            <span className="faq-contact-icon"><i className="bi bi-chat-dots" /></span>
          </div>
          <div className="flex-grow-1">
            <h2>Still need a hand?</h2>
            <p>Use the support button on this page for instant FAQ-based answers, or email our team for account-specific help.</p>
          </div>
          <a className="btn btn-primary" href="mailto:support@routeflow.io">
            <i className="bi bi-envelope me-2" />Contact support
          </a>
        </section>

        <div className="faq-page-links">
          <Link to="/track"><i className="bi bi-radar me-2" />Track a shipment</Link>
          <Link to="/register?role=provider"><i className="bi bi-truck me-2" />Join as a provider</Link>
        </div>
      </main>
    </div>
  );
}
