import React, {
  useState,
  useEffect,
  useReducer,
  useContext,
  useRef,
  useMemo,
  useCallback,
  useLayoutEffect,
  useImperativeHandle,
  useTransition,
  useDeferredValue,
  useId,
  useSyncExternalStore,
  createContext,
  forwardRef
} from "react";

const ThemeContext = createContext();

function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : initialValue;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

function ThemeProvider({ children }) {
  const [dark, setDark] = useState(false);
  const toggleTheme = () => setDark(prev => !prev);
  const value = useMemo(() => ({ dark, toggleTheme }), [dark]);

  return (
    <ThemeContext.Provider value={value}>
      <div
        style={{
          background: dark ? "#111" : "#fff",
          color: dark ? "#fff" : "#000",
          minHeight: "100vh",
          padding: "20px"
        }}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

function todoReducer(state, action) {
  switch (action.type) {
    case "add":
      return [...state, { id: Date.now(), text: action.payload }];
    case "remove":
      return state.filter(t => t.id !== action.payload);
    default:
      return state;
  }
}

const FancyInput = forwardRef((props, ref) => {
  const inputRef = useRef();
  const id = useId();

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current.focus(),
    clear: () => (inputRef.current.value = "")
  }));

  return (
    <>
      <label htmlFor={id}>Custom Input: </label>
      <input id={id} ref={inputRef} {...props} />
    </>
  );
});

const store = {
  value: 0,
  listeners: new Set(),
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  },
  getSnapshot() {
    return this.value;
  },
  increment() {
    this.value++;
    this.listeners.forEach(l => l());
  }
};

function useExternalCounter() {
  return useSyncExternalStore(
    store.subscribe.bind(store),
    store.getSnapshot.bind(store)
  );
}

function Dashboard() {
  const { dark, toggleTheme } = useContext(ThemeContext);

  const [count, setCount] = useState(0);
  const [todos, dispatch] = useReducer(todoReducer, []);
  const [search, setSearch] = useState("");
  const [persistedName, setPersistedName] = useLocalStorage("name", "");
  const debouncedSearch = useDebounce(search, 400);
  const deferredSearch = useDeferredValue(debouncedSearch);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef();
  const boxRef = useRef();
  const externalCount = useExternalCounter();

  useDocumentTitle(`Count: ${count}`);

  useLayoutEffect(() => {
    if (boxRef.current) {
      boxRef.current.style.border = "2px solid red";
    }
  }, []);

  const totalTodos = useMemo(() => todos.length, [todos]);

  const filteredTodos = useMemo(() => {
    return todos.filter(t =>
      t.text.toLowerCase().includes(deferredSearch.toLowerCase())
    );
  }, [todos, deferredSearch]);

  const addTodo = useCallback(() => {
    const value = inputRef.current.value;
    if (!value) return;
    dispatch({ type: "add", payload: value });
    inputRef.current.clear();
  }, []);

  return (
    <div>
      <h1>Hook Playground Dashboard</h1>

      <button onClick={toggleTheme}>
        Toggle Theme ({dark ? "Dark" : "Light"})
      </button>



      <h2>Counter</h2>
      <button onClick={() => setCount(c => c + 1)}>
        Count: {count}
      </button>



      <h2>Persisted Name (useLocalStorage)</h2>
      <input
        value={persistedName}
        onChange={e => setPersistedName(e.target.value)}
        placeholder="Stored in localStorage"
      />



      <h2>Todos</h2>

      <FancyInput ref={inputRef} />
      <button onClick={addTodo}>Add</button>

      <br /><br />

      <input
        placeholder="Search..."
        value={search}
        onChange={e => {
          const val = e.target.value;
          startTransition(() => {
            setSearch(val);
          });
        }}
      />

      {isPending && <p>Filtering...</p>}

      <p>Total Todos: {totalTodos}</p>

      <ul>
        {filteredTodos.map(todo => (
          <li key={todo.id}>
            {todo.text}
            <button
              onClick={() =>
                dispatch({ type: "remove", payload: todo.id })
              }
            >
              X
            </button>
          </li>
        ))}
      </ul>



      <h2>External Store Counter</h2>
      <p>Value: {externalCount}</p>
      <button onClick={() => store.increment()}>
        Increment External
      </button>



      <h2>Measured Box</h2>
      <div
        ref={boxRef}
        style={{
          width: "100px",
          height: "100px",
          marginTop: "10px"
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Dashboard />
    </ThemeProvider>
  );
}