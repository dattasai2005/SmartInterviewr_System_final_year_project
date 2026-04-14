import Prism from 'prismjs';

// Manually verify Prism is available
if (typeof window !== 'undefined') {
    // @ts-ignore
    window.Prism = Prism;
}

export default Prism;
