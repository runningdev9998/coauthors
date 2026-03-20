import { Suspense } from 'react';
import JoinScreen from '@/components/screens/JoinScreen';

/**
 * Root page component (Server Component)
 * Shows the join screen where users can enter their name
 */
export default function Home() {
  return (
    <div className="min-h-screen w-full bg-white px-2.5 py-2.5 sm:px-4 sm:py-6 flex items-center justify-center">
      <div className="mx-auto w-full max-w-[974px] h-[calc(100vh-3rem)] flex flex-col rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center bg-white">
              <div className="text-center">
                <p className="text-gray-600">Loading...</p>
              </div>
            </div>
          }
        >
          <JoinScreen />
        </Suspense>
      </div>
    </div>
  );
}
