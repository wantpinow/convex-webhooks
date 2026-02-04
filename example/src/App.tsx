import "./App.css";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

function App() {
  const hello = useQuery(api.example.helloFromComponent);

  return (
    <>
      <h1>Example App</h1>
      <div className="card">
        <p>Component says: {hello ?? "Loading..."}</p>
        <p>
          See <code>example/convex/example.ts</code> for how to use this
          component
        </p>
      </div>
    </>
  );
}

export default App;
