import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'src/components/Navbar.jsx',
        'src/components/ProductCard.jsx',
        'src/context/AuthContext.jsx',
        'src/context/CartContext.jsx',
        'src/pages/Admin.jsx',
        'src/pages/Carrito.jsx',
        'src/pages/Checkout.jsx',
        'src/pages/Login.jsx',
        'src/pages/Registro.jsx'
      ],
      exclude: ['src/main.jsx', 'src/App.jsx', 'src/**/*.test.{js,jsx}'],
      // Umbral realista para el alcance del proyecto (antes: 46%).
      thresholds: { statements: 80, branches: 70, functions: 80, lines: 80 }
    }
  }
})