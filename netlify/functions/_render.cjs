'use strict';

function escHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escAttr(val) {
  return escHtml(val);
}

function escUrl(url, allowTelMail = false) {
  const s = String(url ?? '').trim();
  if (!s) return '#';
  const low = s.toLowerCase();
  if (low.startsWith('javascript:') || low.startsWith('vbscript:') || low.startsWith('data:text/')) {
    return '#';
  }
  if (allowTelMail && (low.startsWith('tel:') || low.startsWith('mailto:'))) return s;
  if (low.startsWith('https://') || low.startsWith('http://') || s.startsWith('/') || s.startsWith('#') || /^[A-Za-z0-9_./-]+$/.test(s)) {
    return s;
  }
  return '#';
}

function safeDigits(val) {
  const d = String(val ?? '').replace(/\D+/g, '');
  return d || '918890098667';
}

function safeSlug(val) {
  return String(val ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

function cssBgUrl(imgPath) {
  const clean = escUrl(imgPath).replace(/['"\\()]/g, '');
  return `--img: url('${clean}');`;
}

function normalizeSiteUrl(u) {
  const s = String(u || 'https://arsecurirty.site/').trim();
  return s.endsWith('/') ? s : s + '/';
}

function sanitizeSiteData(raw) {
  const d = (raw && typeof raw === 'object') ? JSON.parse(JSON.stringify(raw)) : {};
  d.seo = d.seo || {};
  d.business = d.business || {};
  d.hero = d.hero || {};
  d.hero.slides = Array.isArray(d.hero.slides) ? d.hero.slides : [];
  d.metrics = Array.isArray(d.metrics) ? d.metrics : [];
  d.servicesSection = d.servicesSection || {};
  d.servicesSection.items = Array.isArray(d.servicesSection.items) ? d.servicesSection.items : [];
  d.bookingSection = d.bookingSection || {};
  d.bookingSection.steps = Array.isArray(d.bookingSection.steps) ? d.bookingSection.steps : [];
  d.aboutSection = d.aboutSection || {};
  d.aboutSection.points = Array.isArray(d.aboutSection.points) ? d.aboutSection.points : [];
  d.leaderSection = d.leaderSection || {};
  d.leaderSection.stats = Array.isArray(d.leaderSection.stats) ? d.leaderSection.stats : [];
  d.leaderSection.tags = Array.isArray(d.leaderSection.tags) ? d.leaderSection.tags : [];
  d.gallerySection = d.gallerySection || {};
  d.gallerySection.items = Array.isArray(d.gallerySection.items) ? d.gallerySection.items : [];
  d.testimonialsSection = d.testimonialsSection || {};
  d.testimonialsSection.items = Array.isArray(d.testimonialsSection.items) ? d.testimonialsSection.items : [];
  d.contactSection = d.contactSection || {};
  d.ctaBanner = d.ctaBanner || {};
  d.business.coverageAreas = Array.isArray(d.business.coverageAreas) ? d.business.coverageAreas : [];
  d.faqs = Array.isArray(d.faqs) ? d.faqs : [];
  d.posts = Array.isArray(d.posts) ? d.posts.map((p) => ({
    slug: safeSlug(p.slug || p.title || 'guide'),
    title: String(p.title || '').trim(),
    seoTitle: String(p.seoTitle || p.title || '').trim(),
    seoDesc: String(p.seoDesc || p.summary || '').trim(),
    keywords: String(p.keywords || '').trim(),
    category: String(p.category || 'Jaipur Guide').trim(),
    date: String(p.date || new Date().toISOString().slice(0, 10)).trim(),
    img: String(p.img || '').trim(),
    summary: String(p.summary || '').trim(),
    body: String(p.body || '').trim()
  })).filter((p) => p.slug && p.title) : [];
  return d;
}

function buildHeadSeo(d) {
  const s = d.seo;
  const b = d.business;
  const baseUrl = normalizeSiteUrl(s.canonical);
  const waDigits = safeDigits(b.whatsappNumber);
  const gaId = String(s.gaId || '').replace(/[^A-Za-z0-9_-]/g, '');

  const schemaImages = [];
  for (const sl of d.hero.slides) {
    if (sl.img) schemaImages.push(sl.img.startsWith('http') ? sl.img : baseUrl + sl.img.replace(/^\/+/, ''));
  }
  for (const sv of d.servicesSection.items.slice(0, 4)) {
    if (sv.img) {
      const full = sv.img.startsWith('http') ? sv.img : baseUrl + sv.img.replace(/^\/+/, '');
      if (!schemaImages.includes(full)) schemaImages.push(full);
    }
  }

  const securitySchema = {
    '@context': 'https://schema.org',
    '@type': 'SecurityService',
    name: b.schemaName || 'AR Security',
    alternateName: b.alternateName || 'AR Security Jaipur',
    url: baseUrl,
    image: schemaImages,
    description: s.description || '',
    telephone: b.phoneSchema || b.phoneDisplay || '+91-88900-98667',
    email: b.email || '',
    priceRange: b.priceRange || '₹₹',
    foundingDate: b.foundingDate || b.sinceYear || '2008',
    address: {
      '@type': 'PostalAddress',
      streetAddress: b.streetAddress || '',
      addressLocality: b.locality || 'Jaipur',
      addressRegion: b.region || 'RJ',
      addressCountry: b.country || 'IN'
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: Number(s.geoLat) || 26.9080,
      longitude: Number(s.geoLng) || 75.8838
    },
    hasMap: 'https://maps.google.com/?q=' + encodeURIComponent(b.mapQuery || b.fullAddress || 'Jaipur'),
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '00:00',
        closes: '23:59'
      }
    ],
    areaServed: [{ '@type': 'City', name: b.locality || 'Jaipur' }].concat(
      (b.coverageAreas || []).map((area) => ({ '@type': 'Place', name: `${area}, ${b.locality || 'Jaipur'}` }))
    ),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${b.schemaName || 'AR Security'} Services ${b.locality || 'Jaipur'}`,
      itemListElement: (d.servicesSection.items || []).map((sv) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: sv.title || '' }
      }))
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: String(b.ratingValue || '4.9'),
      reviewCount: String(b.reviewCount || '1500')
    }
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (d.faqs || []).map((item) => ({
      '@type': 'Question',
      name: item.q || '',
      acceptedAnswer: { '@type': 'Answer', text: item.a || '' }
    }))
  };

  const gaBlock = gaId ? `
    <!-- Google Analytics -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=${escAttr(gaId)}"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${escAttr(gaId)}');
    </script>` : '';

  const googleVerif = s.googleVerification
    ? `    <meta name="google-site-verification" content="${escAttr(s.googleVerification)}" />\n`
    : '';

  return `    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
${googleVerif}    <meta name="description" content="${escAttr(s.description)}" />
    <meta name="keywords" content="${escAttr(s.keywords)}" />
    <meta name="robots" content="${escAttr(s.robots || 'index, follow, max-image-preview:large')}" />
    <title>${escHtml(s.title)}</title>
    <link rel="canonical" href="${escAttr(baseUrl)}" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath d='M32 4L8 14v16c0 15 10.2 28.5 24 32 13.8-3.5 24-17 24-32V14L32 4z' fill='%23182531' stroke='%23D19D40' stroke-width='4'/%3E%3Ctext x='32' y='40' text-anchor='middle' font-family='Arial,sans-serif' font-weight='900' font-size='21' fill='%23D19D40'%3EAR%3C/text%3E%3C/svg%3E" />

    <!-- Open Graph, Twitter Card & Local SEO -->
    <meta property="og:site_name" content="${escAttr(s.ogSiteName || 'AR Security Jaipur')}" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:title" content="${escAttr(s.ogTitle || s.title)}" />
    <meta property="og:description" content="${escAttr(s.ogDescription || s.description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escAttr(baseUrl)}" />
    <meta property="og:image" content="${escAttr(escUrl(s.ogImage))}" />
    <meta property="og:image:alt" content="${escAttr(s.ogImageAlt || 'AR Security Jaipur')}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escAttr(s.twitterTitle || s.title)}" />
    <meta name="twitter:description" content="${escAttr(s.twitterDescription || s.description)}" />
    <meta name="twitter:image" content="${escAttr(escUrl(s.ogImage))}" />
    <meta name="geo.region" content="${escAttr((b.country || 'IN') + '-' + (b.region || 'RJ'))}" />
    <meta name="geo.placename" content="${escAttr(s.geoPlacename || 'Jaipur, Rajasthan')}" />
    <meta name="geo.position" content="${Number(s.geoLat) || 26.9080};${Number(s.geoLng) || 75.8838}" />
    <meta name="ICBM" content="${Number(s.geoLat) || 26.9080}, ${Number(s.geoLng) || 75.8838}" />

    <!-- LocalBusiness & Service Schema -->
    <script type="application/ld+json">
${safeJsonLd(securitySchema)}
    </script>
    <script type="application/ld+json">
${safeJsonLd(faqSchema)}
    </script>
${gaBlock}
    <!-- Guard Services USA Design System Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,opsz,wght@0,6..12,400;0,6..12,600;0,6..12,700;0,6..12,800;1,6..12,400&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" data-wa="${waDigits}">`;
}

function buildBodyHtml(d) {
  const b = d.business;
  const h = d.hero;
  const waDigits = safeDigits(b.whatsappNumber);
  const waHref = `https://wa.me/${waDigits}`;
  const telHref = escAttr(escUrl(b.phoneHref || `tel:+${waDigits}`, true));
  const emailSafe = escHtml(b.email || '');
  const phoneSafe = escHtml(b.phoneDisplay || '+91 88900 98667');
  const mapQueryEncoded = encodeURIComponent(b.mapQuery || b.fullAddress || 'Plot No 14 Rathi Krishan Enclave Sumel Road Jamdoli Jaipur');
  const mapLink = `https://maps.google.com/?q=${mapQueryEncoded}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${mapQueryEncoded}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const slidesHtml = (h.slides || []).map((sl, idx) => {
    const fb = sl.fallback ? ` onerror="this.onerror=null; this.src='${escAttr(escUrl(sl.fallback))}';"` : '';
    return `                    <div class="hero-slide${idx === 0 ? ' active' : ''}">
                        <img src="${escAttr(escUrl(sl.img))}" alt="${escAttr(sl.alt || b.name)}"${fb}>
                    </div>`;
  }).join('\n');

  const dotsHtml = (h.slides || []).map((_, idx) =>
    `                    <button class="s-dot${idx === 0 ? ' active' : ''}" data-slide="${idx}" aria-label="Slide ${idx + 1}"></button>`
  ).join('\n');

  const metricsHtml = (d.metrics || []).map((m) =>
    `                <div class="metric-box"><strong>${escHtml(m.val)}</strong><span>${escHtml(m.label)}</span></div>`
  ).join('\n');

  const servicesHtml = (d.servicesSection.items || []).map((sv) => `                    <article class="service-card">
                        <div class="service-photo" style="${escAttr(cssBgUrl(sv.img))}">
                            <img src="${escAttr(escUrl(sv.img))}" alt="${escAttr(sv.title)}">
                            <span class="service-badge">${escHtml(sv.badge)}</span>
                        </div>
                        <div class="service-body">
                            <div>
                                <h3>${escHtml(sv.title)}</h3>
                                <p>${escHtml(sv.desc)}</p>
                            </div>
                            <button class="service-cta" data-book="${escAttr(sv.title)}">${escHtml(sv.ctaText || 'Request Team')} <i class="fas fa-arrow-right"></i></button>
                        </div>
                    </article>`).join('\n\n');

  const serviceOptionsHtml = (d.servicesSection.items || []).map((sv) =>
    `                                <option value="${escAttr(sv.title)}">${escHtml(sv.title)}</option>`
  ).join('\n');

  const stepsHtml = (d.bookingSection.steps || []).map((st) => `                        <div class="b-step">
                            <span class="b-step-num">${escHtml(st.num)}</span>
                            <div>
                                <h4>${escHtml(st.title)}</h4>
                                <p>${escHtml(st.desc)}</p>
                            </div>
                        </div>`).join('\n');

  const aboutPointsHtml = (d.aboutSection.points || []).map((pt) =>
    `                        <li><i class="fas fa-check-circle"></i> ${escHtml(pt)}</li>`
  ).join('\n');

  const leaderStatsHtml = (d.leaderSection.stats || []).map((st) =>
    `                            <div class="l-stat"><strong>${escHtml(st.val)}</strong><span>${escHtml(st.label)}</span></div>`
  ).join('\n');

  const leaderTagsHtml = (d.leaderSection.tags || []).map((tg) =>
    `                            <span class="tag">${escHtml(tg)}</span>`
  ).join('\n');

  const gItems = d.gallerySection.items || [];
  const psoCount = gItems.filter((g) => g.cat === 'pso').length;
  const fieldCount = gItems.filter((g) => g.cat !== 'pso').length;
  const galleryCardsHtml = gItems.map((g) => {
    const cat = g.cat === 'pso' ? 'pso' : 'field';
    return `                    <div class="g-card" data-cat="${cat}" data-cap="${escAttr(g.cap)}" style="${escAttr(cssBgUrl(g.img))}"><img src="${escAttr(escUrl(g.img))}" alt="${escAttr(g.cap)}"><div class="g-over"><span>${escHtml(g.badge || 'View')}</span><i class="fas fa-expand"></i></div></div>`;
  }).join('\n');

  const reviewsHtml = (d.testimonialsSection.items || []).map((rv) => `                    <article class="review-card">
                        <div>
                            <div class="stars"><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i></div>
                            <p>“${escHtml(rv.text)}”</p>
                        </div>
                        <div class="author"><div class="avatar">${escHtml(rv.initials)}</div><div><h4>${escHtml(rv.name)}</h4><span>${escHtml(rv.location)}</span></div></div>
                    </article>`).join('\n');

  const postsSectionHtml = (d.posts && d.posts.length > 0) ? `
        <!-- SEO GUIDES & LOCAL UPDATES -->
        <section class="section section-tint" id="guides">
            <div class="container">
                <div class="section-head">
                    <span class="section-kicker">Jaipur Security Guides</span>
                    <h2 class="section-title">Local Safety Insights &amp; Service Guides</h2>
                    <p class="section-sub">Helpful guides on hiring trained bouncers, VIP guards, and event security in Jaipur</p>
                </div>
                <div class="posts-grid">
${d.posts.map((p) => `                    <article class="post-card">
                        ${p.img ? `<div class="service-photo" style="height:210px; ${escAttr(cssBgUrl(p.img))}"><img src="${escAttr(escUrl(p.img))}" alt="${escAttr(p.title)}"><span class="service-badge">${escHtml(p.category)}</span></div>` : ''}
                        <div class="post-card-body">
                            <div>
                                <span style="font-size:12px; font-weight:700; color:#9A6E1D;">${escHtml(p.date)}</span>
                                <h3>${escHtml(p.title)}</h3>
                                <p>${escHtml(p.summary)}</p>
                            </div>
                            <a href="posts/${escAttr(p.slug)}.html" class="service-cta">Read Full Guide <i class="fas fa-arrow-right"></i></a>
                        </div>
                    </article>`).join('\n')}
                </div>
            </div>
        </section>` : '';

  const footerServicesHtml = (d.servicesSection.items || []).slice(0, 5).map((sv) =>
    `<li><a href="#services">${escHtml(sv.title)}</a></li>`
  ).join('');

  return `    <!-- 1. HEADER -->
    <header class="site-header">
        <div class="container header-inner">
            <a href="#home" class="brand" aria-label="${escAttr(b.schemaName || 'AR Security')} Home">
                <svg width="46" height="48" viewBox="0 0 46 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M23 3L5 10V23C5 34.5 12.6 42.8 23 45C33.4 42.8 41 34.5 41 23V10L23 3Z" fill="#182531" stroke="#D19D40" stroke-width="2.5"/>
                    <text x="23" y="29" text-anchor="middle" fill="#D19D40" font-family="Nunito Sans, sans-serif" font-size="16" font-weight="800">AR</text>
                </svg>
                <div class="brand-text-wrap">
                    <span class="brand-name">${escHtml(b.name || 'AR SECURITY')}</span>
                    <span class="brand-sub">${escHtml(b.tagline || 'TRUST • INTEGRITY • PROTECTION')}</span>
                </div>
            </a>

            <nav aria-label="Primary Navigation">
                <ul class="nav-list">
                    <li><a href="#home" class="nav-link active">Home</a></li>
                    <li><a href="#about" class="nav-link">About Us</a></li>
                    <li><a href="#services" class="nav-link">Our Services</a></li>
                    <li><a href="#team" class="nav-link">Our Team</a></li>
                    <li><a href="#testimonials" class="nav-link">Reviews</a></li>
                    <li><a href="#contact" class="nav-link">Contact</a></li>
                </ul>
            </nav>

            <a href="${waHref}" target="_blank" rel="noopener" class="btn-whatsapp-header">
                <span>Connect on WhatsApp</span>
                <i class="fab fa-whatsapp" style="font-size:16px;"></i>
            </a>

            <div class="header-mobile-actions">
                <a href="${telHref}" class="mob-icon-btn" aria-label="Call AR Security"><i class="fas fa-phone-alt"></i></a>
                <a href="${waHref}" target="_blank" rel="noopener" class="mob-icon-btn wa" aria-label="WhatsApp AR Security"><i class="fab fa-whatsapp"></i></a>
                <button class="mobile-toggle" id="mobileToggle" aria-label="Open menu"><i class="fas fa-bars"></i></button>
            </div>
        </div>
    </header>

    <div class="mobile-drawer" id="mobileDrawer" aria-hidden="true">
        <div class="drawer-head">
            <span class="brand-name">${escHtml(b.name || 'AR SECURITY')}</span>
            <button class="drawer-close" id="drawerClose" aria-label="Close menu"><i class="fas fa-times"></i></button>
        </div>
        <a href="#home" class="drawer-link">Home</a>
        <a href="#about" class="drawer-link">About Us</a>
        <a href="#services" class="drawer-link">Our Services</a>
        <a href="#team" class="drawer-link">Our Team</a>
        <a href="#gallery" class="drawer-link">Gallery</a>
        <a href="#testimonials" class="drawer-link">Reviews</a>
        <a href="#contact" class="drawer-link">Contact</a>
        <a href="${waHref}" target="_blank" rel="noopener" class="btn-gold" style="margin-top:auto;"><i class="fab fa-whatsapp"></i> Connect on WhatsApp</a>
    </div>

    <main>
        <!-- 2. HERO BANNER CAROUSEL -->
        <section class="hero-carousel" id="home" aria-label="Hero showcase">
            <div class="hero-media-stage" id="heroStage">
                <div class="hero-slides">
${slidesHtml}
                </div>
                <div class="hero-scrim"></div>

                <button class="slider-arrow slider-prev" id="slidePrev" aria-label="Previous slide"><i class="fas fa-chevron-left"></i></button>
                <button class="slider-arrow slider-next" id="slideNext" aria-label="Next slide"><i class="fas fa-chevron-right"></i></button>

                <div class="slider-dots">
${dotsHtml}
                </div>
            </div>

            <div class="hero-inner">
                <div class="container">
                    <div class="hero-card">
                        <h1>${escHtml(h.title)}</h1>
                        <p class="hero-card-sub">${escHtml(h.subtitle)}</p>
                        <div class="hero-btn-row">
                            <a href="#request-team" class="btn-gold">${escHtml(h.primaryBtn || 'Get a Free Quote')} <i class="fas fa-arrow-right"></i></a>
                            <a href="${telHref}" class="btn-glass-white"><i class="fas fa-phone-alt"></i> ${escHtml(h.secondaryBtnPrefix || 'Call Now:')} ${phoneSafe}</a>
                        </div>
                        <div class="hero-trust-row">
                            <div class="trust-stat">
                                <div class="trust-stat-icon"><i class="fas fa-award"></i></div>
                                <div>
                                    <strong>${escHtml(h.stat1Val)}</strong>
                                    <span>${escHtml(h.stat1Label)}</span>
                                </div>
                            </div>
                            <div class="trust-stat">
                                <div class="trust-stat-icon"><i class="fas fa-headset"></i></div>
                                <div>
                                    <strong>${escHtml(h.stat2Val)}</strong>
                                    <span>${escHtml(h.stat2Label)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- 3. METRICS BAR -->
        <section class="metrics-strip">
            <div class="container metrics-grid">
${metricsHtml}
            </div>
        </section>

        <!-- 4. PHOTO-BACKED SERVICES GRID -->
        <section class="section" id="services">
            <div class="container">
                <div class="section-head">
                    <span class="section-kicker">${escHtml(d.servicesSection.kicker)}</span>
                    <h2 class="section-title">${escHtml(d.servicesSection.title)}</h2>
                    <p class="section-sub">${escHtml(d.servicesSection.subtitle)}</p>
                </div>

                <div class="services-grid">
${servicesHtml}
                </div>
            </div>
        </section>

        <!-- 5. BOOKING & RAPID DEPLOYMENT SECTION -->
        <section class="dispatch-band" id="request-team">
            <div class="container booking-layout">
                <div class="booking-left">
                    <span class="section-kicker" style="background:rgba(209,157,64,0.18); color:var(--color-accent); border:1px solid rgba(209,157,64,0.45);">${escHtml(d.bookingSection.kicker)}</span>
                    <h2>${escHtml(d.bookingSection.title)}</h2>
                    <p>${escHtml(d.bookingSection.subtitle)}</p>

                    <div class="booking-steps">
${stepsHtml}
                    </div>

                    <div class="booking-direct-btns">
                        <a href="${telHref}" class="btn-gold"><i class="fas fa-phone-alt"></i> Call ${phoneSafe}</a>
                        <a href="${waHref}" target="_blank" rel="noopener" class="btn-wa-green"><i class="fab fa-whatsapp" style="font-size:16px;"></i> Chat on WhatsApp</a>
                    </div>
                </div>

                <div class="dispatch-box">
                    <div class="dispatch-head">
                        <h3>${escHtml(d.bookingSection.boxTitle)}</h3>
                        <p>${escHtml(d.bookingSection.boxSub)}</p>
                    </div>

                    <form id="quickDispatchForm" class="dispatch-grid">
                        <div class="d-field full">
                            <label for="qdService">Service Required</label>
                            <select id="qdService" class="d-input">
${serviceOptionsHtml}
                            </select>
                        </div>
                        <div class="d-field">
                            <label for="qdCount">Team Size</label>
                            <select id="qdCount" class="d-input">
                                <option value="2 Guards / Bouncers">2 Guards / Bouncers</option>
                                <option value="4 Guards / Bouncers" selected>4 Guards / Bouncers</option>
                                <option value="8-12 Guards / Bouncers">8–12 Guards / Bouncers</option>
                                <option value="15+ Event Squad">15+ Event Squad</option>
                            </select>
                        </div>
                        <div class="d-field">
                            <label for="qdShift">Duty Shift</label>
                            <select id="qdShift" class="d-input">
                                <option value="8 Hours Shift">8 Hours Shift</option>
                                <option value="12 Hours Shift" selected>12 Hours Shift</option>
                                <option value="24/7 Day &amp; Night">24/7 Day &amp; Night</option>
                            </select>
                        </div>
                        <div class="d-field">
                            <label for="qdUniform">Preferred Attire</label>
                            <select id="qdUniform" class="d-input">
                                <option value="Black Safari / Bouncer Suit">Black Safari / Bouncer Suit</option>
                                <option value="Tactical Black Uniform">Tactical Black Uniform</option>
                                <option value="Formal Security Guard Uniform">Formal Guard Uniform</option>
                            </select>
                        </div>
                        <div class="d-field">
                            <label for="qdArea">Area in Jaipur</label>
                            <input type="text" id="qdArea" class="d-input" placeholder="e.g. Vaishali Nagar, Malviya Nagar" required>
                        </div>
                        <div class="d-field">
                            <label for="qdName">Your Name</label>
                            <input type="text" id="qdName" class="d-input" placeholder="Full name" required>
                        </div>
                        <div class="d-field">
                            <label for="qdPhone">Phone Number</label>
                            <input type="tel" id="qdPhone" class="d-input" placeholder="+91 98XXX XXXXX" required>
                        </div>
                        <div class="d-field full" style="margin-top:4px;">
                            <button type="submit" class="btn-gold" style="width:100%; height:50px;"><i class="fab fa-whatsapp" style="font-size:17px;"></i> Confirm &amp; Get Quote on WhatsApp</button>
                        </div>
                    </form>
                </div>
            </div>
        </section>

        <!-- 6. WHY CHOOSE US -->
        <section class="section" id="about">
            <div class="container why-grid">
                <div class="why-media">
                    <img src="${escAttr(escUrl(d.aboutSection.img))}" alt="${escAttr(d.aboutSection.imgAlt || b.name)}" onerror="this.onerror=null; this.src='helicopter-squad.jpg';">
                    <div class="why-bar">
                        <span>${escHtml(d.aboutSection.barLeft)}</span>
                        <span style="color:var(--color-accent);">${escHtml(d.aboutSection.barRight)}</span>
                    </div>
                </div>
                <div>
                    <span class="section-kicker">${escHtml(d.aboutSection.kicker)}</span>
                    <h2 class="section-title">${escHtml(d.aboutSection.title)}</h2>
                    <p class="section-sub">${escHtml(d.aboutSection.subtitle)}</p>
                    <ul class="why-list">
${aboutPointsHtml}
                    </ul>
                    <div class="booking-direct-btns">
                        <a href="${telHref}" class="btn-navy"><i class="fas fa-phone-alt"></i> Call ${phoneSafe}</a>
                        <a href="${waHref}" target="_blank" rel="noopener" class="btn-wa-green"><i class="fab fa-whatsapp" style="font-size:16px;"></i> WhatsApp Quote</a>
                    </div>
                </div>
            </div>
        </section>

        <!-- 7. TEAM LEADER -->
        <section class="section section-tint" id="team">
            <div class="container">
                <div class="section-head">
                    <span class="section-kicker">${escHtml(d.leaderSection.kicker)}</span>
                    <h2 class="section-title">${escHtml(d.leaderSection.title)}</h2>
                    <p class="section-sub">${escHtml(d.leaderSection.subtitle)}</p>
                </div>
                <div class="leader-card">
                    <div class="leader-media" style="${escAttr(cssBgUrl(d.leaderSection.img))}">
                        <img src="${escAttr(escUrl(d.leaderSection.img))}" alt="${escAttr(d.leaderSection.name)} - Security Team Leader">
                    </div>
                    <div class="leader-body">
                        <span class="section-kicker" style="align-self:flex-start;">${escHtml(d.leaderSection.badge)}</span>
                        <h3>${escHtml(d.leaderSection.name)}</h3>
                        <p>${escHtml(d.leaderSection.bio)}</p>
                        <div class="leader-metrics">
${leaderStatsHtml}
                        </div>
                        <div class="tag-row" style="margin-bottom:22px;">
${leaderTagsHtml}
                        </div>
                        <div class="booking-direct-btns">
                            <a href="${telHref}" class="btn-navy"><i class="fas fa-phone-alt"></i> Call Team Leader</a>
                            <a href="${waHref}" target="_blank" rel="noopener" class="btn-wa-green"><i class="fab fa-whatsapp"></i> Message on WhatsApp</a>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- 8. GALLERY -->
        <section class="section" id="gallery">
            <div class="container">
                <div class="section-head">
                    <span class="section-kicker">${escHtml(d.gallerySection.kicker)}</span>
                    <h2 class="section-title">${escHtml(d.gallerySection.title)}</h2>
                    <p class="section-sub">${escHtml(d.gallerySection.subtitle)}</p>
                </div>
                <div class="filter-row">
                    <button class="f-btn active" data-filter="all">All Photos (${gItems.length})</button>
                    <button class="f-btn" data-filter="pso">Armed PSO &amp; Convoy (${psoCount})</button>
                    <button class="f-btn" data-filter="field">Bouncer &amp; Events (${fieldCount})</button>
                </div>
                <div class="gallery-grid">
${galleryCardsHtml}
                </div>
            </div>
        </section>
${postsSectionHtml}

        <!-- 9. TESTIMONIALS -->
        <section class="section section-tint" id="testimonials">
            <div class="container">
                <div class="section-head">
                    <span class="section-kicker">${escHtml(d.testimonialsSection.kicker)}</span>
                    <h2 class="section-title">${escHtml(d.testimonialsSection.title)}</h2>
                    <p class="section-sub">${escHtml(d.testimonialsSection.subtitle)}</p>
                </div>
                <div class="reviews-grid">
${reviewsHtml}
                </div>
            </div>
        </section>

        <!-- 10. CONTACT & GOOGLE MAP -->
        <section class="section" id="contact">
            <div class="container contact-grid">
                <div>
                    <span class="section-kicker">${escHtml(d.contactSection.kicker)}</span>
                    <h2 class="section-title">${escHtml(d.contactSection.title)}</h2>
                    <p class="section-sub">${escHtml(d.contactSection.subtitle)}</p>
                    <div class="c-box">
                        <i class="fas fa-map-marker-alt"></i>
                        <div>
                            <h4>Visit Us</h4>
                            <p>${escHtml(b.streetAddress)}<br>${escHtml(b.locality)}, ${escHtml(b.region)}</p>
                            <a href="${escAttr(mapLink)}" target="_blank" rel="noopener" class="c-box-action">View on Google Maps <i class="fas fa-arrow-right"></i></a>
                        </div>
                    </div>
                    <div class="c-box">
                        <i class="fas fa-phone-alt"></i>
                        <div>
                            <h4>Call Us (24/7 Helpline)</h4>
                            <p><a href="${telHref}">${phoneSafe}</a></p>
                            <a href="${telHref}" class="c-box-action">Tap to Call Now <i class="fas fa-arrow-right"></i></a>
                        </div>
                    </div>
                    <div class="c-box">
                        <i class="fas fa-envelope"></i>
                        <div>
                            <h4>Email &amp; WhatsApp</h4>
                            <p><a href="mailto:${escAttr(b.email)}">${emailSafe}</a></p>
                            <a href="${waHref}" target="_blank" rel="noopener" class="c-box-action" style="color:#16A34A;">Chat on WhatsApp <i class="fab fa-whatsapp"></i></a>
                        </div>
                    </div>
                </div>
                <div class="c-form">
                    <h3>${escHtml(d.contactSection.formTitle)}</h3>
                    <form id="contactForm">
                        <div class="f-row">
                            <div class="f-group"><label for="name">Full Name</label><input type="text" id="name" class="f-ctrl" placeholder="Your name" required></div>
                            <div class="f-group"><label for="phone">Phone Number</label><input type="tel" id="phone" class="f-ctrl" placeholder="Your phone" required></div>
                        </div>
                        <div class="f-group"><label for="email">Email Address</label><input type="email" id="email" class="f-ctrl" placeholder="Your email" required></div>
                        <div class="f-group"><label for="message">Message</label><textarea id="message" class="f-ctrl" placeholder="Tell us about your security needs..."></textarea></div>
                        <div style="display:grid; grid-template-columns:1fr; gap:10px;">
                            <button type="submit" class="btn-gold" style="width:100%; height:48px;"><i class="fab fa-whatsapp" style="font-size:17px;"></i> Send on WhatsApp</button>
                            <a href="${telHref}" class="btn-navy" style="width:100%; height:46px;"><i class="fas fa-phone-alt"></i> Or Call ${phoneSafe}</a>
                        </div>
                    </form>
                </div>
            </div>
            <div class="container">
                <div class="map-card">
                    <div class="map-bar">
                        <div>
                            <h3><i class="fas fa-map-marked-alt" style="color:var(--color-accent); margin-right:6px;"></i> ${escHtml(b.schemaName || 'AR Security')} Jaipur Office &amp; Dispatch Center</h3>
                            <p>${escHtml(b.fullAddress)}</p>
                        </div>
                        <a href="${escAttr(mapLink)}" target="_blank" rel="noopener" class="btn-navy"><i class="fas fa-directions"></i> Open in Google Maps</a>
                    </div>
                    <iframe class="map-frame" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="AR Security Jaipur Office Location on Google Maps" src="${escAttr(mapEmbedUrl)}" allowfullscreen></iframe>
                    <div class="areas-strip">
                        <strong>Jaipur Coverage Areas:</strong>
                        <span>${escHtml((b.coverageAreas || []).join(' • '))}</span>
                    </div>
                </div>
            </div>
        </section>

        <!-- 11. PRE-FOOTER EMERGENCY CTA BANNER -->
        <section class="cta-banner">
            <div class="container cta-banner-inner">
                <div>
                    <h2>${escHtml(d.ctaBanner.title)}</h2>
                    <p>${escHtml(d.ctaBanner.subtitle)}</p>
                </div>
                <div class="cta-banner-btns">
                    <a href="${telHref}" class="btn-gold"><i class="fas fa-phone-alt"></i> Call ${phoneSafe}</a>
                    <a href="${waHref}" target="_blank" rel="noopener" class="btn-wa-green"><i class="fab fa-whatsapp" style="font-size:17px;"></i> WhatsApp Now</a>
                </div>
            </div>
        </section>
    </main>

    <footer>
        <div class="container">
            <div class="footer-grid">
                <div>
                    <div class="brand" style="margin-bottom:12px;">
                        <svg width="42" height="44" viewBox="0 0 46 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                            <path d="M23 3L5 10V23C5 34.5 12.6 42.8 23 45C33.4 42.8 41 34.5 41 23V10L23 3Z" fill="#182531" stroke="#D19D40" stroke-width="2.5"/>
                            <text x="23" y="29" text-anchor="middle" fill="#D19D40" font-family="Nunito Sans, sans-serif" font-size="16" font-weight="800">AR</text>
                        </svg>
                        <div class="brand-text-wrap"><span class="brand-name">${escHtml(b.name || 'AR SECURITY')}</span><span class="brand-sub">${escHtml(b.tagline || 'TRUST • INTEGRITY • PROTECTION')}</span></div>
                    </div>
                    <p style="font-size:14px; color:#CBD5E1; margin-bottom:16px;">${escHtml(b.footerBio)}</p>
                    <div class="booking-direct-btns">
                        <a href="${telHref}" class="btn-gold" style="padding:10px 16px;"><i class="fas fa-phone-alt"></i> Call Now</a>
                        <a href="${waHref}" target="_blank" rel="noopener" class="btn-wa-green" style="padding:10px 16px;"><i class="fab fa-whatsapp"></i> WhatsApp</a>
                    </div>
                </div>
                <div class="footer-col"><h4>Quick Links</h4><ul><li><a href="#home">Home</a></li><li><a href="#services">Our Services</a></li><li><a href="#request-team">Book Bouncers</a></li><li><a href="#about">About Us</a></li><li><a href="#contact">Contact</a></li></ul></div>
                <div class="footer-col"><h4>Services</h4><ul>${footerServicesHtml}</ul></div>
                <div class="footer-col"><h4>Jaipur Office</h4><ul><li><a href="${telHref}">${phoneSafe}</a></li><li><a href="mailto:${escAttr(b.email)}">${emailSafe}</a></li><li><span style="font-size:13px; color:#94A3B8;">${escHtml(b.shortAddress)}</span></li></ul></div>
            </div>
            <div class="copyright">
                <span>${escHtml(b.copyrightLeft)}</span>
                <span>${escHtml(b.copyrightRight)}</span>
            </div>
        </div>
    </footer>

    <!-- Floating Desktop Call & WhatsApp Dock -->
    <div class="floating-dock" aria-label="Quick Contact Actions">
        <a href="${telHref}" class="float-pill float-call"><i class="fas fa-phone-alt"></i> Call ${phoneSafe}</a>
        <a href="${waHref}" target="_blank" rel="noopener" class="float-pill float-wa"><i class="fab fa-whatsapp" style="font-size:17px;"></i> WhatsApp Quote</a>
    </div>

    <div class="sticky-mobile">
        <a href="${telHref}" class="btn-navy"><i class="fas fa-phone-alt"></i> Call Now</a>
        <a href="${waHref}" target="_blank" rel="noopener" class="btn-wa-green"><i class="fab fa-whatsapp" style="font-size:16px;"></i> WhatsApp</a>
    </div>

    <div class="lightbox" id="lightbox" role="dialog" aria-modal="true">
        <button class="lb-btn lb-close" id="lbClose" aria-label="Close"><i class="fas fa-times"></i></button>
        <button class="lb-btn lb-prev" id="lbPrev" aria-label="Previous"><i class="fas fa-chevron-left"></i></button>
        <div class="lb-box"><img id="lbImg" src="" alt=""><p id="lbCap"></p></div>
        <button class="lb-btn lb-next" id="lbNext" aria-label="Next"><i class="fas fa-chevron-right"></i></button>
    </div>`;
}

function renderPostContent(bodyText) {
  const blocks = String(bodyText || '').split(/\n\s*\n/);
  const out = [];
  for (const raw of blocks) {
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => l.startsWith('- ') || l.startsWith('* '))) {
      out.push('<ul>' + lines.map((l) => `<li>${escHtml(l.slice(2).trim())}</li>`).join('') + '</ul>');
      continue;
    }
    for (const line of lines) {
      if (line.startsWith('## ')) {
        out.push(`<h2>${escHtml(line.slice(3).trim())}</h2>`);
      } else if (line.startsWith('# ')) {
        out.push(`<h2>${escHtml(line.slice(2).trim())}</h2>`);
      } else {
        out.push(`<p>${escHtml(line)}</p>`);
      }
    }
  }
  return out.join('\n                ');
}

function renderIndexHtml(templateStr, rawData) {
  const d = sanitizeSiteData(rawData);
  const waDigits = safeDigits(d.business.whatsappNumber);
  return templateStr
    .replace('{{HEAD_SEO}}', buildHeadSeo(d))
    .replace('{{BODY_HTML}}', buildBodyHtml(d))
    .replaceAll('{{WHATSAPP_DIGITS}}', waDigits);
}

function renderPostHtml(postTemplateStr, rawData, post) {
  const d = sanitizeSiteData(rawData);
  const b = d.business;
  const s = d.seo;
  const baseUrl = normalizeSiteUrl(s.canonical);
  const postUrl = `${baseUrl}posts/${post.slug}.html`;
  const waDigits = safeDigits(b.whatsappNumber);
  const waHref = `https://wa.me/${waDigits}`;
  const telHref = escAttr(escUrl(b.phoneHref || `tel:+${waDigits}`, true));
  const gaId = String(s.gaId || '').replace(/[^A-Za-z0-9_-]/g, '');
  const rawImg = post.img ? (post.img.startsWith('http') ? post.img : '../' + post.img.replace(/^\/+/, '')) : '';
  const absImg = post.img ? (post.img.startsWith('http') ? post.img : baseUrl + post.img.replace(/^\/+/, '')) : baseUrl + 'hero-jaipur-palace.jpg';

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seoDesc || post.summary,
    datePublished: post.date,
    image: absImg,
    author: { '@type': 'Organization', name: b.schemaName || 'AR Security' },
    publisher: { '@type': 'Organization', name: b.schemaName || 'AR Security' }
  };

  const headSeo = `<title>${escHtml(post.seoTitle || post.title)} | ${escHtml(b.schemaName || 'AR Security')}</title>
    <meta name="description" content="${escAttr(post.seoDesc || post.summary)}" />
    ${post.keywords ? `<meta name="keywords" content="${escAttr(post.keywords)}" />` : ''}
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${escAttr(postUrl)}" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath d='M32 4L8 14v16c0 15 10.2 28.5 24 32 13.8-3.5 24-17 24-32V14L32 4z' fill='%23182531' stroke='%23D19D40' stroke-width='4'/%3E%3Ctext x='32' y='40' text-anchor='middle' font-family='Arial,sans-serif' font-weight='900' font-size='21' fill='%23D19D40'%3EAR%3C/text%3E%3C/svg%3E" />
    <meta property="og:title" content="${escAttr(post.seoTitle || post.title)}" />
    <meta property="og:description" content="${escAttr(post.seoDesc || post.summary)}" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${escAttr(postUrl)}" />
    <meta property="og:image" content="${escAttr(absImg)}" />
    <script type="application/ld+json">
${safeJsonLd(articleSchema)}
    </script>${gaId ? `
    <script async src="https://www.googletagmanager.com/gtag/js?id=${escAttr(gaId)}"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escAttr(gaId)}');</script>` : ''}`;

  const bodyHtml = `<header>
        <div class="wrap nav-row">
            <a href="../index.html" class="brand">
                <svg width="38" height="40" viewBox="0 0 46 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M23 3L5 10V23C5 34.5 12.6 42.8 23 45C33.4 42.8 41 34.5 41 23V10L23 3Z" fill="#182531" stroke="#D19D40" stroke-width="2.5"/><text x="23" y="29" text-anchor="middle" fill="#D19D40" font-family="Nunito Sans, sans-serif" font-size="16" font-weight="800">AR</text></svg>
                <div><span class="brand-name">${escHtml(b.name || 'AR SECURITY')}</span><span class="brand-sub">${escHtml(b.tagline || 'JAIPUR • 24/7 PROTECTION')}</span></div>
            </a>
            <div class="head-btns">
                <a href="../index.html" class="btn btn-navy"><i class="fas fa-arrow-left"></i> Home</a>
                <a href="${telHref}" class="btn btn-gold"><i class="fas fa-phone-alt"></i> ${escHtml(b.phoneDisplay || '+91 88900 98667')}</a>
                <a href="${waHref}" target="_blank" rel="noopener" class="btn btn-wa"><i class="fab fa-whatsapp"></i> WhatsApp</a>
            </div>
        </div>
    </header>
    <main>
        <article class="article-shell">
            <div class="crumb"><a href="../index.html">Home</a> &rsaquo; <a href="../index.html#guides">Guides</a> &rsaquo; ${escHtml(post.category)}</div>
            ${rawImg ? `<div class="hero-media"><img src="${escAttr(escUrl(rawImg))}" alt="${escAttr(post.title)}"></div>` : ''}
            <div class="article-body">
                <span class="tag">${escHtml(post.category)}</span>
                <h1>${escHtml(post.title)}</h1>
                <div class="meta-line">Published ${escHtml(post.date)} • ${escHtml(b.schemaName || 'AR Security')} Jaipur</div>
                <div class="content">
                ${renderPostContent(post.body || post.summary)}
                </div>
                <div class="cta-box">
                    <div>
                        <h3>Need Security Guards or Bouncers in Jaipur?</h3>
                        <p>24/7 rapid response • Licensed &amp; verified team since ${escHtml(b.sinceYear || '2008')}</p>
                    </div>
                    <div class="head-btns">
                        <a href="${telHref}" class="btn btn-gold"><i class="fas fa-phone-alt"></i> Call ${escHtml(b.phoneDisplay || '+91 88900 98667')}</a>
                        <a href="${waHref}" target="_blank" rel="noopener" class="btn btn-wa"><i class="fab fa-whatsapp"></i> WhatsApp Quote</a>
                    </div>
                </div>
            </div>
        </article>
    </main>
    <footer>${escHtml(b.copyrightLeft || '© 2026 AR Security Jaipur')} • ${escHtml(b.shortAddress || 'Jamdoli, Jaipur')}</footer>`;

  return postTemplateStr
    .replace('{{POST_HEAD_SEO}}', headSeo)
    .replace('{{POST_BODY_HTML}}', bodyHtml);
}

function renderSitemapXml(rawData) {
  const d = sanitizeSiteData(rawData);
  const baseUrl = normalizeSiteUrl(d.seo.canonical);
  const today = new Date().toISOString().slice(0, 10);
  const urls = new Map();
  urls.set(baseUrl, today);

  for (const p of d.posts) {
    urls.set(`${baseUrl}posts/${p.slug}.html`, p.date || today);
  }
  for (const extra of (d.seo.extraSitemapUrls || [])) {
    const clean = String(extra || '').trim();
    if (!clean) continue;
    const full = clean.startsWith('http') ? clean : baseUrl + clean.replace(/^\/+/, '');
    if (!urls.has(full)) urls.set(full, today);
  }

  const items = Array.from(urls.entries()).map(([loc, lastmod]) => `  <url>\n    <loc>${escHtml(loc)}</loc>\n    <lastmod>${escHtml(lastmod)}</lastmod>\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

function renderRobotsTxt(rawData) {
  const d = sanitizeSiteData(rawData);
  const baseUrl = normalizeSiteUrl(d.seo.canonical);
  const custom = String(d.seo.robotsTxt || '').trim();
  if (custom) return custom + '\n';
  return `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${baseUrl}sitemap.xml\n`;
}

module.exports = {
  escHtml,
  escAttr,
  escUrl,
  safeSlug,
  safeDigits,
  sanitizeSiteData,
  renderIndexHtml,
  renderPostHtml,
  renderSitemapXml,
  renderRobotsTxt
};
