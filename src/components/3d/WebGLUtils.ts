import { useEffect, useState } from 'react';

export interface WebGLCapabilities {
  supported: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
}

export function detectWebGLCapabilities(): WebGLCapabilities {
  if (typeof window === 'undefined') {
    return { supported: false, isSoftwareGl: true, prefersReducedMotion: true };
  }
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: true, prefersReducedMotion };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl, prefersReducedMotion };
  } catch {
    return { supported: false, isSoftwareGl: true, prefersReducedMotion };
  }
}

export function useWebGLCapabilities(): WebGLCapabilities {
  const [caps, setCaps] = useState<WebGLCapabilities>(() => detectWebGLCapabilities());

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      setCaps((prev) => ({ ...prev, prefersReducedMotion: mq.matches }));
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return caps;
}
