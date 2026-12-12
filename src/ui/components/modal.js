// Ventana modal sobre <dialog>. El navegador ya atrapa el foco y cierra con Escape.
// HTML esperado:
//   <button data-open-modal="mi-ventana">Abrir</button>
//   <dialog class="modal" id="mi-ventana" aria-labelledby="mi-titulo">
//     <div class="modal__body"> ... <button data-close-modal>Cerrar</button> </div>
//   </dialog>

export function openModal(dialog) {
  if (!dialog.open) dialog.showModal();
}

export function closeModal(dialog) {
  if (dialog.open) dialog.close();
}

// Activa los botones [data-open-modal] y [data-close-modal], y el cierre al tocar fuera de la ventana.
export function initModals(root = document) {
  root.querySelectorAll('[data-open-modal]').forEach((button) => {
    button.addEventListener('click', () => {
      const dialog = document.getElementById(button.dataset.openModal);
      if (dialog) openModal(dialog);
    });
  });
  root.querySelectorAll('dialog.modal').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog || event.target.closest('[data-close-modal]')) closeModal(dialog);
    });
  });
}
