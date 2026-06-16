import AppLayout from './components/layout/AppLayout';
import ArcadeBackground from './components/layout/ArcadeBackground';

function App() {
  return (
    <div className="arcade-root-frame relative h-full w-full">
      <ArcadeBackground />
      <AppLayout />
    </div>
  );
}

export default App;
