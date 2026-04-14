// Ensure Prism is available globally before loading components
import PrismCore from 'prismjs';

// Set global Prism BEFORE importing language components
if (typeof window !== 'undefined') {
    (window as any).Prism = PrismCore;
}

// Now import language components (they will extend window.Prism)
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-cpp';

// Import theme
import 'prismjs/themes/prism-tomorrow.css';

export default PrismCore;
