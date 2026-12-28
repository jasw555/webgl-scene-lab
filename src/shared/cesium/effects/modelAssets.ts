export const assetDirectory = `${import.meta.env?.BASE_URL ?? './'}cesium-demo/`;

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return '请检查本地模型资源是否完整';
}
