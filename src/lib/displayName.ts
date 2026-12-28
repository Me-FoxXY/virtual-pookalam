// The remembered name is a form preference only. Room access stays in the
// server-issued session cookie, even when the name is forgotten.
const nameKey = "virtual-pookalam.display-name";

export function savedName() {
  try {
    const name = localStorage.getItem(nameKey) ?? "";
    return name.length <= 32 ? name : "";
  } catch {
    return "";
  }
}

export function rememberName(name: string) {
  try {
    if (name) localStorage.setItem(nameKey, name);
    else localStorage.removeItem(nameKey);
  } catch {
    // Browsers that disallow storage can still create and join rooms.
  }
}
