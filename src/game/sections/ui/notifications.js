    /* =====================================================================
     * 5. TOAST NOTIFICATION & AVATAR KANVAS
     * ===================================================================== */
    function showToast(text, kind = 'info', durationMs = 3400) {
      const box = document.getElementById('toast-container');
      if (!box) return;
      const styles = {
        info: 'bg-slate-900/90 border-sky-400/50 text-sky-100',
        success: 'bg-emerald-950/95 border-emerald-400/60 text-emerald-100',
        warn: 'bg-amber-950/95 border-amber-400/60 text-amber-100',
        danger: 'bg-rose-950/95 border-rose-400/60 text-rose-100',
        error: 'bg-rose-950/95 border-rose-400/60 text-rose-100'
      };
      const el = document.createElement('div');
      el.className = `toast-anim px-3.5 py-2.5 rounded-2xl border shadow-xl text-xs font-semibold backdrop-blur-md text-center ${styles[kind] || styles.info}`;
      el.textContent = text;
      box.appendChild(el);
      const maxVisibleToasts = window.innerWidth <= 640 ? 2 : 4;
      while (box.children.length > maxVisibleToasts) box.firstChild.remove();
      setTimeout(() => {
        el.style.transition = 'opacity 0.25s ease';
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 260);
      }, Math.max(0, (Number(durationMs) || 0) - 260));
    }

    function generateAvatarDataURL({ gender = 'M', shirt = '#0284c7', skin = '#e7b892', hijab = false }) {
      const c = document.createElement('canvas');
      c.width = 96; c.height = 96;
      const g = c.getContext('2d');
      g.fillStyle = '#1e293b'; g.fillRect(0, 0, 96, 96);
      g.fillStyle = shirt;
      g.beginPath(); g.arc(48, 98, 34, Math.PI, 0); g.fill();
      if (hijab) {
        g.fillStyle = shirt;
        g.beginPath(); g.arc(48, 44, 24, 0, Math.PI * 2); g.fill();
      } else if (gender === 'F') {
        g.fillStyle = '#1e1b18';
        g.beginPath(); g.arc(48, 43, 22, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = skin;
      g.beginPath(); g.arc(48, 44, 17, 0, Math.PI * 2); g.fill();
      if (gender === 'M') {
        g.fillStyle = '#1e1b18';
        g.beginPath(); g.arc(48, 38, 17, Math.PI, 0); g.fill();
      }
      g.fillStyle = '#1c1917';
      g.beginPath(); g.arc(42, 43, 2.1, 0, Math.PI * 2); g.arc(54, 43, 2.1, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#7c2d12'; g.lineWidth = 2;
      g.beginPath(); g.arc(48, 48, 5, 0.2, Math.PI - 0.2); g.stroke();
      return c.toDataURL('image/png');
    }
