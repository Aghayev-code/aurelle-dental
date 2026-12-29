import './Words.css';

/** The testimonial layout, holding space. It contains no quotation, because there are no patients to quote. */
export function Words() {
  return (
    <section className="words on-dark" data-tone="dark" aria-labelledby="words-title">
      <div className="container words-grid">
        <h2 id="words-title" data-lines>This space is kept for the words of real patients.</h2>
        <div className="words-side">
          <dl>
            <div><dt>Quotation</dt><dd>In the patient’s own words, unedited</dd></div>
            <div><dt>Name</dt><dd>As the patient wishes to be shown</dd></div>
            <div><dt>Treatment and date</dt><dd>So a reader can judge relevance</dd></div>
            <div><dt>Consent</dt><dd>Written, dated and easy to withdraw</dd></div>
          </dl>
          <p className="demo">Placeholder. Aurelle Dental is fictional, so no reviews are shown here.</p>
        </div>
      </div>
    </section>
  );
}
