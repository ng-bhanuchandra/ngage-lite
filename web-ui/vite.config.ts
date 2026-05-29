import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react({
            // This option allows JSX in .js files
            include: "**/*.{jsx,tsx,js,ts}",
            babel: {
                plugins: [
                    // Additional Babel plugins can be added here if needed
                ],
                presets: [
                    ['@babel/preset-react', { runtime: 'automatic' }],
                    ['@babel/preset-typescript']
                ]
            }
        }),
        svgr({
            svgrOptions: {
                exportType: 'named',
                ref: true,
                svgo: false,
                titleProp: true,
            },
            include: '**/*.svg',
        }),
    ],
    css: {
        postcss: './postcss.config.cjs',
    },
    resolve: {
        alias: {
            '@/lib/utils': path.resolve(__dirname, 'src/shadcn/lib/utils'),
            '@/components/ui': path.resolve(__dirname, 'src/shadcn/components/ui/'),
            '@/componentsv2': path.resolve(__dirname, 'src/componentsv2'),
            '@/componentsv2/ui': path.resolve(__dirname, 'src/componentsv2/ui'),
            '@/componentsv2/theme': path.resolve(__dirname, 'src/componentsv2/theme'),
            // Add direct path aliases for src directory
            'src': path.resolve(__dirname, 'src'),
            // Add specific component aliases for direct imports
            'src/shadcn/components/ui': path.resolve(__dirname, 'src/shadcn/components/ui'),
            'src/shadcn/lib': path.resolve(__dirname, 'src/shadcn/lib')
        },
        extensions: ['.mjs', '.js', '.jsx', '.ts', '.tsx', '.json'] // Explicitly define extensions to support
    },
    optimizeDeps: {
        esbuildOptions: {
            loader: {
                '.js': 'jsx',
                '.ts': 'tsx',
            },
        },
    },
    esbuild: {
        jsx: 'automatic',
        loader: 'jsx',
        include: /src\/.*\.[jt]sx?$/,
        exclude: [],
    },
    build: {
        outDir: 'build',
        sourcemap: true,
        // Ignore TypeScript errors during build
        minify: true,
        rollupOptions: {
            plugins: [
                {
                    name: 'treat-js-as-jsx',
                    transform(code, id) {
                        if (!id.match(/node_modules/) && id.match(/\.[jt]s$/)) {
                            return {
                                code: code.replace(/from\s+["']react["']/g, 'from "react"'),
                                map: null
                            };
                        }
                    }
                }
            ]
        }
    },
    server: {
        port: 3000,
        open: true,
    }
});