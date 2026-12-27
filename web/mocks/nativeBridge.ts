export function setKeepAwake() {}
export function endLockScreenSession() {}

export async function saveTextFile(fileName: string, content: string): Promise<boolean> {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/markdown' }));
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
  return true;
}
