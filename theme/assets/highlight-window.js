if (!customElements.get('highlight-cart-button')) {
  customElements.define(
    'highlight-cart-button',
    class HighlightCartButton extends HTMLElement {
      constructor() {
        super();
        this.onSubmit = this.onSubmit.bind(this);
      }

      connectedCallback() {
        this.form = this.querySelector('form');
        this.submitButton = this.querySelector('[type="submit"]');
        this.loadingLabel = this.querySelector('.highlight-window__loading-label');
        this.errorMessage = this.querySelector('.highlight-window__error');
        this.form?.addEventListener('submit', this.onSubmit);
      }

      disconnectedCallback() {
        this.form?.removeEventListener('submit', this.onSubmit);
      }

      get cart() {
        return document.querySelector('cart-drawer') || document.querySelector('cart-notification');
      }

      async onSubmit(event) {
        event.preventDefault();
        if (this.submitButton.classList.contains('is-loading')) return;

        const cart = this.cart;
        const formData = new FormData(this.form);

        if (cart) {
          formData.append(
            'sections',
            cart.getSectionsToRender().map((section) => section.id)
          );
          formData.append('sections_url', window.location.pathname);
          cart.setActiveElement(this.submitButton);
        }

        this.showError();
        this.setLoading(true);

        try {
          const response = await fetch(`${window.routes?.cart_add_url ?? '/cart/add'}.js`, {
            method: 'POST',
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            body: formData,
          });
          const data = await response.json();

          if (!response.ok || data.status) {
            this.showError(data.description || data.message);
            this.publishCartError(formData.get('id'), data);
            return;
          }

          if (!cart) {
            window.location = window.routes?.cart_url ?? '/cart';
            return;
          }

          this.publishCartUpdate(formData.get('id'), data);
          cart.renderContents(data);
          cart.classList.remove('is-empty');
        } catch (error) {
          console.error(error);
          this.showError(this.dataset.errorMessage);
        } finally {
          this.setLoading(false);
        }
      }

      setLoading(isLoading) {
        this.submitButton.classList.toggle('is-loading', isLoading);
        this.submitButton.setAttribute('aria-busy', isLoading);
        if (this.loadingLabel) this.loadingLabel.hidden = !isLoading;
      }

      showError(message) {
        if (!this.errorMessage) return;
        this.errorMessage.textContent = message || '';
        this.errorMessage.hidden = !message;
      }

      publishCartUpdate(variantId, cartData) {
        if (typeof publish !== 'function' || typeof PUB_SUB_EVENTS === 'undefined') return;
        publish(PUB_SUB_EVENTS.cartUpdate, { source: 'highlight-window', productVariantId: variantId, cartData });
      }

      publishCartError(variantId, response) {
        if (typeof publish !== 'function' || typeof PUB_SUB_EVENTS === 'undefined') return;
        publish(PUB_SUB_EVENTS.cartError, {
          source: 'highlight-window',
          productVariantId: variantId,
          errors: response.errors || response.description,
          message: response.message,
        });
      }
    }
  );
}
