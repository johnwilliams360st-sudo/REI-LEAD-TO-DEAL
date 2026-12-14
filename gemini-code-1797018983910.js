document.addEventListener('DOMContentLoaded', () => {
  const data = window.REI_DATA;

  // 1. Render Services (Home Preview + Full Catalog)
  function createServiceCard(service) {
    return `
      <article class="card">
        <div>
          <div class="card-num">${String(service.id).padStart(2, '0')}</div>
          <h3>${service.title}</h3>
          <ul>
            ${service.items.map((item) => `<li>${item}</li>`).join('')}
          </ul>
        </div>
        <button type="button" class="btn btn-navy btn-sm" data-open-modal="${service.title}">
          Inquire About Service
        </button>
      </article>
    `;
  }

  const homeFeaturedEl = document.getElementById('homeFeaturedServices');
  if (homeFeaturedEl) {
    const featuredIds = [1, 10, 11, 12, 4, 14];
    homeFeaturedEl.innerHTML = data.services
      .filter((s) => featuredIds.includes(s.id))
      .map(createServiceCard)
      .join('');
  }

  const allServicesEl = document.getElementById('allServicesGrid');
  let activeCategory = 'all';
  let searchQuery = '';

  function renderServices() {
    if (!allServicesEl) return;
    const filtered = data.services.filter((s) => {
      const catMatch = activeCategory === 'all' || s.category === activeCategory;
      const text = `${s.title} ${s.items.join(' ')}`.toLowerCase();
      const queryMatch = !searchQuery || text.includes(searchQuery);
      return catMatch && queryMatch;
    });
    allServicesEl.innerHTML = filtered.length
      ? filtered.map(createServiceCard).join('')
      : '<p>No services matched your search filter. Try another keyword.</p>';
  }
  renderServices();

  document.querySelectorAll('#serviceFilterTabs .filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#serviceFilterTabs .filter-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category;
      renderServices();
    });
  });

  const searchInput = document.getElementById('serviceSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderServices();
    });
  }

  // 2. Render Industries
  const industriesEl = document.getElementById('industriesGrid');
  if (industriesEl) {
    industriesEl.innerHTML = data.industries
      .map(
        (ind) => `
        <article class="card">
          <div>
            <span class="section-tag">${ind.badge}</span>
            <h3>${ind.title}</h3>
            <p>${ind.summary}</p>
            <ul>${ind.workflows.map((w) => `<li>${w}</li>`).join('')}</ul>
          </div>
          <a href="#hire" class="btn btn-navy btn-sm" data-route="hire">Discuss ${ind.title} Setup</a>
        </article>`
      )
      .join('');
  }

  // 3. Render Technology & Tools
  const techEl = document.getElementById('techCategoriesGrid');
  if (techEl) {
    techEl.innerHTML = data.techCategories
      .map(
        (cat) => `
        <article class="card">
          <div>
            <h3>${cat.category}</h3>
            <p>${cat.description}</p>
            <div class="tool-chips">
              ${cat.tools.map((tool) => `<span class="tool-chip">${tool}</span>`).join('')}
            </div>
          </div>
        </article>`
      )
      .join('');
  }

  // 4. Render Portfolio
  const portfolioEl = document.getElementById('portfolioGrid');
  if (portfolioEl) {
    portfolioEl.innerHTML = data.portfolio
      .map(
        (item) => `
        <article class="card">
          <div>
            <span class="section-tag">${item.tag}</span>
            <h3>${item.title}</h3>
            <p><strong>Tools Used:</strong> ${item.stack}</p>
            <p>${item.summary}</p>
          </div>
          <button type="button" class="btn btn-gold btn-sm" data-open-modal="Build Similar: ${item.title}">
            Request Similar Workflow
          </button>
        </article>`
      )
      .join('');
  }

  // 5. Render Resources + Interactive Reader
  const resourcesEl = document.getElementById('resourcesGrid');
  const readerEl = document.getElementById('resourceReader');
  if (resourcesEl) {
    resourcesEl.innerHTML = data.resources
      .map(
        (res) => `
        <article class="card">
          <div>
            <span class="section-tag">${res.tag}</span>
            <h3>${res.title}</h3>
            <p>${res.summary}</p>
          </div>
          <button type="button" class="btn btn-navy btn-sm" data-read-resource="${res.id}">
            Read Playbook
          </button>
        </article>`
      )
      .join('');
  }

  document.addEventListener('click', (e) => {
    const readBtn = e.target.closest('[data-read-resource]');
    if (readBtn && readerEl) {
      const item = data.resources.find((r) => r.id === readBtn.dataset.readResource);
      if (item) {
        readerEl.hidden = false;
        readerEl.innerHTML = `
          <span class="section-tag">${item.tag}</span>
          <h2>${item.title}</h2>
          <p>${item.summary}</p>
          <ul>${item.sections.map((sec) => `<li>${sec}</li>`).join('')}</ul>
        `;
        readerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  });

  // 6. Multi-Page Navigation Router
  const validRoutes = ['home', 'services', 'industries', 'technology', 'portfolio', 'resources', 'about', 'hire', 'contact'];
  const mobileNav = document.getElementById('mobileNav');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');

  function navigateTo(route) {
    const target = validRoutes.includes(route) ? route : 'home';
    document.querySelectorAll('.page-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `page-${target}`);
    });
    document.querySelectorAll('[data-route]').forEach((link) => {
      link.classList.toggle('active', link.dataset.route === target);
    });
    if (mobileNav) mobileNav.hidden = true;
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('click', (e) => {
    const routeLink = e.target.closest('[data-route]');
    if (routeLink) {
      e.preventDefault();
      const route = routeLink.dataset.route;
      window.location.hash = route;
      navigateTo(route);
    }
  });

  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = !mobileNav.hidden;
      mobileNav.hidden = isOpen;
      mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
    });
  }

  const initialHash = window.location.hash.replace('#', '');
  if (validRoutes.includes(initialHash)) {
    navigateTo(initialHash);
  }

  // 7. Copy Email to Clipboard
  document.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-copy-email]');
    if (!copyBtn) return;
    const email = copyBtn.dataset.copyEmail;
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const temp = document.createElement('input');
      temp.value = email;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    setTimeout(() => {
      copyBtn.textContent = originalText;
    }, 2000);
  });

  // 8. Consultation Modal
  const modal = document.getElementById('consultationModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const modalServiceInput = document.getElementById('modal-service');

  document.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-open-modal]');
    if (openBtn && modal) {
      if (modalServiceInput) modalServiceInput.value = openBtn.dataset.openModal || '';
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
    }
  });

  if (closeModalBtn && modal) {
    closeModalBtn.addEventListener('click', () => {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
      }
    });
  }

  // 9. Form Validation & Backend Submission (/api/inquiries)
  document.querySelectorAll('.validated-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = form.querySelector('.form-feedback');
      feedback.className = 'form-feedback';
      feedback.textContent = '';

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      payload.formType = form.dataset.formType || 'Website Inquiry';

      // Clear previous errors
      form.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
      form.querySelectorAll('input').forEach((el) => el.classList.remove('has-error'));

      let hasError = false;
      const nameVal = (payload.name || '').trim();
      const phoneVal = (payload.phone || '').trim();
      const emailVal = (payload.email || '').trim();

      if (nameVal.length < 2) {
        setFieldError(form, 'name', 'Client name is required.');
        hasError = true;
      }
      if (phoneVal.replace(/\D/g, '').length < 7) {
        setFieldError(form, 'phone', 'A valid phone number is required.');
        hasError = true;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setFieldError(form, 'email', 'A valid email address is required.');
        hasError = true;
      }

      if (hasError) {
        feedback.className = 'form-feedback error';
        feedback.textContent = 'Please fill in your required Name, Phone Number, and Email Address.';
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';

      try {
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.message || 'Submission could not be completed.');
        }
        feedback.className = 'form-feedback success';
        feedback.textContent = `${result.message} (Ref: ${result.leadId})`;
        form.reset();
      } catch (err) {
        feedback.className = 'form-feedback error';
        feedback.textContent = err.message || 'Unable to send right now. Please email Johnwilliams6276@gmail.com.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    });
  });

  function setFieldError(form, fieldName, message) {
    const input = form.querySelector(`[name="${fieldName}"]`);
    const errSpan = form.querySelector(`[data-error-for="${fieldName}"]`);
    if (input) input.classList.add('has-error');
    if (errSpan) errSpan.textContent = message;
  }
});