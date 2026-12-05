import '@testing-library/jest-dom/vitest';

// Prevent jsdom navigation errors from anchor clicks in export tests
const originalClick = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
  if (this.href?.startsWith('blob:')) {
    return;
  }
  return originalClick.call(this);
};

// jsdom 31 removed the internal Blob buffer handle that vitest's URL.createObjectURL
// compat shim relies on; stub the object-URL API with inert fake URLs so export
// code under test (which only uses the URLs to feed a mocked Image) does not throw.
{
  let objectUrlCounter = 0;
  URL.createObjectURL = (blob: Blob): string => {
    objectUrlCounter += 1;
    return `blob:jsdom-fake-${objectUrlCounter}-${blob.type.replace(/[^a-z0-9.+-]/gi, '')}`;
  };
  URL.revokeObjectURL = (url: string): void => {
    if (!url.startsWith('blob:jsdom-fake-')) {
      throw new TypeError(`URL.revokeObjectURL: invalid URL ${url}`);
    }
  };
}

if (!Blob.prototype.text) {
  Object.defineProperty(Blob.prototype, 'text', {
    value: function text(this: Blob): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    },
    writable: true,
    configurable: true,
  });
}
