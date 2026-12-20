/// <reference types="vite/client" />

declare module '*.geojson?url' {
  const src: string;
  export default src;
}

declare module '*.geojson?raw' {
  const content: string;
  export default content;
}
