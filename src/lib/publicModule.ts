// An absolute URL, not a bare "/path": Turbopack keeps a literal specifier in the server chunk,
// and the OpenNext esbuild pass then tries to resolve it as a file and fails.
export function importPublicModule(path: string): Promise<unknown> {
  return import(/* turbopackIgnore: true */ new URL(path, self.location.origin).href);
}
