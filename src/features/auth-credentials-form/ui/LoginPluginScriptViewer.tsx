import * as React from 'react';

// A broken optional plugin must not take down the sign-in form.
class PluginBoundary extends React.Component<React.PropsWithChildren, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function LoginPluginScriptViewer() {
  const [plugin, setPlugin] = React.useState<React.ReactNode>(null);
  React.useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    async function load() {
      const response = await fetch('/api/v1/plugins/script/0', { signal: controller.signal });
      if (response.status === 404) return;
      if (!response.ok) throw new Error(response.statusText);
      const script = await response.text();
      if (controller.signal.aborted) return;
      // Existing GML login plugins are JavaScript expressions receiving React.
      const Component = new Function('React', 'return ' + script)(React);
      if (typeof Component === 'function') setPlugin(<Component />);
    }
    load()
      .catch((error) => {
        if (!controller.signal.aborted) console.warn('Login plugin failed', error);
      })
      .finally(() => clearTimeout(timeout));
    return () => controller.abort();
  }, []);
  return <PluginBoundary>{plugin}</PluginBoundary>;
}
