
import { Link } from 'react-router-dom'
import { Home, ArrowLeft } from 'lucide-react'

const NotFound = () => {
  return (
    <div className="min-h-screen bg-green-50 flex items-center justify-center px-4">
      <div className="max-w-lg w-full text-center">
        <p className="text-green-600 font-semibold text-lg">
          ShopEase
        </p>

        <h1 className="text-8xl font-bold text-green-600 mt-4">
          404
        </h1>

        <h2 className="text-2xl font-bold text-gray-900 mt-4">
          Page Not Found
        </h2>

        <p className="text-gray-600 mt-3">
          Sorry, the page you are looking for does not exist
          or may have been moved.
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-green-600 text-green-700 rounded-lg hover:bg-green-100 transition"
          >
            <ArrowLeft size={18} />
            Go Back
          </button>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            <Home size={18} />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFound
