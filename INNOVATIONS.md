# EJaJBezjaj OS - Innowacje

## 🧬 Agent DNA (`packages/agent-dna`)

### Opis
Symulacja ewolucji biologicznej dla agentów AI. Każdy agent posiada unikalny "genom" składający się z cech wpływających na jego zachowanie.

### Cechy (Geny)
- **creativity** (0.0-1.0): Tendencja do generowania nietypowych rozwiązań
- **precision** (0.0-1.0): Dokładność wykonywania zadań
- **risk_tolerance** (0.0-1.0): Skłonność do podejmowania ryzykownych decyzji
- **generation**: Numer generacji (wyższy = bardziej ewoluowany)
- **parentIds**: ID agentów rodzicielskich

### Funkcje Ewolucyjne

```typescript
// Krzyżowanie genów dwóch agentów
crossover(parent1: AgentDNA, parent2: AgentDNA): AgentDNA

// Mutacja losowa cech
mutate(dna: AgentDNA, rate: number): AgentDNA

// Selekcja najlepszych agentów
selectBest(agents: AgentConfig[], metric: 'success_rate' | 'speed'): AgentConfig[]
```

---

## ⏳ Temporal Sandbox (`packages/temporal-sandbox`)

### Opis
Mechanizm "Time-Travel" pozwalający na cofanie stanu systemu do poprzednich migawek (snapshots).

### Funkcjonalności
- **Snapshot Creation**: Automatyczne migawki przed każdą krytyczną operacją
- **State Restoration**: Przywracanie dowolnego snapshotu
- **Branching**: Tworzenie alternatywnych linii czasowych do testowania scenariuszy
- **Auto-Cleanup**: Usuwanie starych snapshotów poza oknem czasowym

### API
```typescript
class TemporalSandbox {
  createSnapshot(label?: string): Snapshot
  restore(snapshotId: string): boolean
  listSnapshots(): Snapshot[]
  createBranch(fromSnapshot: string): Branch
  compareSnapshots(id1: string, id2: string): Diff
}
```

---

## 🔤 Semantic DSL (`packages/semantic-dsl`)

### Opis
Skompresowany język komunikacji międzyagentowej redukujący koszty tokenów LLM o ~70%.

### Tokenizacja Intencji
Zamiast pełnych zdań, agenci używają strukturalnych tokenów:

| Pełny Tekst | Semantic DSL |
|------------|--------------|
| "Write to main.ts" | `[ACT:WRITE][FILE:main.ts]` |
| "Read config.json" | `[ACT:READ][FILE:config.json]` |
| "Execute command" | `[ACT:EXEC][CMD:npm install]` |

### Struktura Komunikatu
```
[ACT:<action>][TARGET:<resource>][PARAMS:<json>][PRIORITY:<1-5>]
```

---

## 🧠 Neural UI (`apps/neural-ui`)

### Opis
Wizualizacja "myśli" systemu w czasie rzeczywistym przy użyciu React Flow.

### Komponenty
- **Agent Nodes**: Kolorowe węzły reprezentujące agentów
- **Task Flow Graph**: Graf zależności zadań
- **Live Metrics**: Wykresy Recharts w czasie rzeczywistym
- **Thought Stream**: Panel z myślami agentów

### Technologie
- React Flow, Zustand, Recharts, WebSocket

---

## 📊 Dashboard Features

1. **Real-time Health Monitoring**
2. **DAG Visualization**
3. **Agent Manager z Prompt Editor**
4. **Telemetry System z Heatmap**
5. **Admin Panel z System Controls**
