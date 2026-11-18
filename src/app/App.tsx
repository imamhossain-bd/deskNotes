import { Dashboard } from '../components/dashboard/Dashboard';
import { StickyNoteWindow } from '../components/notes/StickyNoteWindow';

export function App() {
  const noteId = new URLSearchParams(window.location.search).get('noteId');

  if (noteId) {
    return <StickyNoteWindow noteId={noteId} />;
  }

  return <Dashboard />;
}

export default App;
