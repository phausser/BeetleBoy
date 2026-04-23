export function createInput() {
  const keys = new Set();
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
  };

  function syncInput() {
    input.left = keys.has("ArrowLeft") || keys.has("KeyA");
    input.right = keys.has("ArrowRight") || keys.has("KeyD");
    input.up = keys.has("ArrowUp") || keys.has("KeyW");
    input.down = keys.has("ArrowDown") || keys.has("KeyS");
  }

  document.addEventListener("keydown", (event) => {
    keys.add(event.code);
    syncInput();
  });

  document.addEventListener("keyup", (event) => {
    keys.delete(event.code);
    syncInput();
  });

  window.addEventListener("blur", () => {
    keys.clear();
    syncInput();
  });

  return input;
}
