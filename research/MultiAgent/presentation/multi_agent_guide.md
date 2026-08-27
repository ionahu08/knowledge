# Multi-Agent Systems: Complete Beginner's Guide

A step-by-step guide to building intelligent systems with multiple AI agents working together.

---

## Part 1: What is a Multi-Agent System?

### Single Agent vs Multi-Agent

**Single Agent:**
```
User Request
    ↓
Claude (One AI)
    ↓
Response
```

Claude tries to do everything: analyze food, fetch data, make recommendations, all in one request.

**Multi-Agent:**
```
User Request
    ↓
Orchestrator (decides who does what)
    ↓ (delegates to specialized agents)
    ├→ Agent A (analyze food)
    ├→ Agent B (fetch nutrition data)
    ├→ Agent C (make recommendations)
    ↓
Orchestrator (combines results)
    ↓
Response
```

Each agent specializes in one task. The orchestrator coordinates them.

### Why Use Multiple Agents?

1. **Specialization** — Each agent is expert at one thing
2. **Parallel Processing** — Multiple agents work simultaneously
3. **Better Quality** — Specialized agents > generalist
4. **Easier to Debug** — Find which agent failed
5. **Scalability** — Add more agents without rewriting

**Example from NomNom:**
- **Analyze Agent** — Looks at food photo, identifies ingredients
- **Nutrition Agent** — Calculates calories and macros
- **Recommendation Agent** — Suggests healthier alternatives
- **Orchestrator** — Coordinates all three

---

## Part 2: Understanding Agent Patterns

### Pattern 1: Orchestrator-Worker (Most Common)

**How it works:**
```
Orchestrator (main coordinator)
    ↓
    ├→ Worker 1 (task A)
    ├→ Worker 2 (task B)  
    └→ Worker 3 (task C)
    ↓
Orchestrator combines results
```

**When to use:**
- You have distinct, independent tasks
- Each task can run in parallel
- Results need to be combined at the end

**Example:**
```
User uploads food photo

Orchestrator decides:
  1. "Analyze Agent, analyze this photo"
  2. "Nutrition Agent, calculate macros"
  3. "Recommendation Agent, find alternatives"

All three run at same time → Results combined
```

---

### Pattern 2: Generator-Critic (Quality Control)

**How it works:**
```
Generator Agent
    ↓ (creates first draft)
    ↓
Critic Agent
    ↓ (checks for mistakes)
    ↓
Generator Agent (fixes based on feedback)
    ↓
Final Response
```

**When to use:**
- You need high-quality output
- One agent creates, another verifies
- Iterative improvement

**Example:**
```
Generator: "I recommend eating this salad"
Critic: "But user is allergic to lettuce!"
Generator: "I recommend eating this pasta instead"
Critic: "Good! User will like this."
```

---

### Pattern 3: Debate-and-Vote (Consensus)

**How it works:**
```
Agent A (perspective 1)
    ↓
Agent B (perspective 2)
    ↓
Agent C (perspective 3)
    ↓
Judge Agent (votes on best answer)
    ↓
Final Answer
```

**When to use:**
- Complex decisions with multiple viewpoints
- Want to avoid hallucinations
- Need high confidence

**Example:**
```
Agent A: "User is doing well on protein"
Agent B: "User needs more calcium"
Agent C: "User should eat more vegetables"
Judge: "All three are right. Final recommendation includes all three."
```

---

### Pattern 4: Pipeline (Sequential Processing)

**How it works:**
```
Input
  ↓
Agent 1 (process)
  ↓
Agent 2 (process)
  ↓
Agent 3 (process)
  ↓
Output
```

Each agent passes output to next agent. Like a factory assembly line.

**When to use:**
- Tasks must happen in specific order
- Each step depends on previous step
- Data transformation

**Example:**
```
Input: Food photo
  ↓
Agent 1: Identify food → "Pizza"
  ↓
Agent 2: Lookup nutrition → "600 calories"
  ↓
Agent 3: Compare to goals → "80% of daily intake"
  ↓
Output: Complete analysis
```

---

### Pattern 5: Hierarchical (Tree Structure)

**How it works:**
```
        Manager Agent
           ↓
    ┌──────┼──────┐
    ↓      ↓      ↓
  Team A  Team B  Team C
  (agents)(agents)(agents)
```

Teams handle sub-tasks, manager coordinates.

**When to use:**
- Very large problems
- Natural hierarchy exists
- Multiple levels of coordination

---

## Part 3: Defining Subagents

### Step 1: Create a Schema for Each Agent

A **schema** is a blueprint that defines:
- What inputs the agent receives
- What output the agent produces
- What fields are required

**Example: Analyze Agent Schema**

```python
from pydantic import BaseModel

class FoodAnalysisSchema(BaseModel):
    """Schema for Analyze Agent"""
    food_name: str  # What food is in photo
    ingredients: list[str]  # List of ingredients
    cuisine_type: str  # Italian, Chinese, etc.
    is_homemade: bool  # Or restaurant food

class AnalyzeAgentRequest(BaseModel):
    """What we send to Analyze Agent"""
    image_data: str  # Base64 encoded image
    user_preferences: dict  # User's likes/dislikes

class AnalyzeAgentResponse(BaseModel):
    """What Analyze Agent returns"""
    analysis: FoodAnalysisSchema
```

### Step 2: Define Agent Instructions (System Prompt)

Each agent needs a **system prompt** that tells it what to do.

**Analyze Agent Prompt:**
```
You are a food identification expert.

Your job:
1. Look at the food photo
2. Identify the food name
3. List all ingredients you see
4. Determine cuisine type
5. Judge if homemade or restaurant

Be specific. If you're unsure, say so.

Return JSON with: food_name, ingredients, cuisine_type, is_homemade
```

**Nutrition Agent Prompt:**
```
You are a nutrition expert.

Your job:
1. Receive food name and ingredients
2. Calculate calories
3. Calculate macros (protein, carbs, fat)
4. Identify allergens

Use USDA database knowledge.

Return JSON with: calories, protein_g, carbs_g, fat_g, allergens
```

**Recommendation Agent Prompt:**
```
You are a health coach.

Your job:
1. Receive user's food choice and nutrition
2. Receive user's health goals
3. Suggest healthier alternatives
4. Explain why they're better

Be encouraging but honest.

Return JSON with: recommendations, reasoning
```

---

## Part 4: Implementing Each Pattern

### Pattern 1: Orchestrator-Worker Implementation

**Code Structure:**
```python
from anthropic import Anthropic

client = Anthropic()

# Define each worker with its own prompt
ANALYZE_PROMPT = """You are a food identification expert..."""
NUTRITION_PROMPT = """You are a nutrition expert..."""
RECOMMENDATION_PROMPT = """You are a health coach..."""

# Worker 1: Analyze
def analyze_food(image_data):
    response = client.messages.create(
        model="claude-opus",
        system=ANALYZE_PROMPT,
        messages=[
            {
                "role": "user",
                "content": f"Analyze this food: {image_data}"
            }
        ]
    )
    return response.content[0].text

# Worker 2: Nutrition
def get_nutrition(food_name, ingredients):
    response = client.messages.create(
        model="claude-opus",
        system=NUTRITION_PROMPT,
        messages=[
            {
                "role": "user",
                "content": f"Food: {food_name}, Ingredients: {ingredients}"
            }
        ]
    )
    return response.content[0].text

# Worker 3: Recommendation
def get_recommendations(food_name, nutrition, health_goals):
    response = client.messages.create(
        model="claude-opus",
        system=RECOMMENDATION_PROMPT,
        messages=[
            {
                "role": "user",
                "content": f"Food: {food_name}, Nutrition: {nutrition}, Goals: {health_goals}"
            }
        ]
    )
    return response.content[0].text

# ORCHESTRATOR (coordinates all workers)
def orchestrate_food_analysis(image_data, health_goals):
    print("🎯 Orchestrator starting...")
    
    # Step 1: Call Analyze Agent
    print("📸 Analyzing food...")
    food_analysis = analyze_food(image_data)
    
    # Step 2: Call Nutrition Agent
    print("🥗 Calculating nutrition...")
    nutrition = get_nutrition(food_analysis, ...)
    
    # Step 3: Call Recommendation Agent
    print("💡 Getting recommendations...")
    recommendations = get_recommendations(food_analysis, nutrition, health_goals)
    
    # Step 4: Combine results
    result = {
        "analysis": food_analysis,
        "nutrition": nutrition,
        "recommendations": recommendations
    }
    
    return result

# Usage
result = orchestrate_food_analysis(image_data, health_goals)
```

**How It Works:**
1. Orchestrator receives request
2. Calls Worker 1 (Analyze) → gets food name
3. Calls Worker 2 (Nutrition) → gets macros
4. Calls Worker 3 (Recommendation) → gets suggestions
5. Combines all results
6. Returns to user

---

### Pattern 2: Generator-Critic Implementation

```python
def generator_agent(prompt):
    """First draft generator"""
    response = client.messages.create(
        model="claude-opus",
        system="""You are a creative writer. Generate a detailed health recommendation.""",
        messages=[{"role": "user", "content": prompt}]
    )
    return response.content[0].text

def critic_agent(draft):
    """Quality checker"""
    response = client.messages.create(
        model="claude-opus",
        system="""You are a fact-checker. Review this recommendation:
        
        Check for:
        1. Factual accuracy
        2. User allergies/preferences
        3. Feasibility
        4. Tone
        
        If problems found, describe what needs fixing.""",
        messages=[{"role": "user", "content": f"Review: {draft}"}]
    )
    return response.content[0].text

def generator_critic_loop(user_food, user_goals, max_iterations=3):
    """Generator-Critic Pattern"""
    
    draft = generator_agent(f"Recommend a healthy alternative to {user_food}")
    
    for iteration in range(max_iterations):
        print(f"Iteration {iteration + 1}:")
        
        # Critic reviews
        feedback = critic_agent(draft)
        print(f"Critic feedback: {feedback}")
        
        if "acceptable" in feedback.lower() or "good" in feedback.lower():
            break
        
        # Generator fixes based on feedback
        draft = generator_agent(
            f"Previous draft: {draft}\n\nFeedback: {feedback}\n\nFix the issues."
        )
        print(f"Generator improved: {draft}")
    
    return draft

# Usage
final_recommendation = generator_critic_loop("pizza", {"goal": "lose weight"})
```

**How It Works:**
1. Generator creates first draft
2. Critic checks for problems
3. If problems exist, generator fixes them
4. Loop repeats until good quality
5. Return final result

---

### Pattern 3: Debate-and-Vote Implementation

```python
def agent_perspective_a():
    """First perspective"""
    return client.messages.create(
        model="claude-opus",
        system="You are a nutritionist focused on macros.",
        messages=[{"role": "user", "content": "Should user eat more protein?"}]
    ).content[0].text

def agent_perspective_b():
    """Second perspective"""
    return client.messages.create(
        model="claude-opus",
        system="You are a doctor focused on overall health.",
        messages=[{"role": "user", "content": "Should user eat more protein?"}]
    ).content[0].text

def agent_perspective_c():
    """Third perspective"""
    return client.messages.create(
        model="claude-opus",
        system="You are a fitness coach focused on performance.",
        messages=[{"role": "user", "content": "Should user eat more protein?"}]
    ).content[0].text

def judge_agent(perspectives):
    """Vote on best answer"""
    debate_summary = "\n".join([
        f"Nutritionist: {perspectives[0]}",
        f"Doctor: {perspectives[1]}",
        f"Fitness Coach: {perspectives[2]}"
    ])
    
    return client.messages.create(
        model="claude-opus",
        system="You are a final judge. Read these perspectives and decide the best advice.",
        messages=[{"role": "user", "content": debate_summary}]
    ).content[0].text

def debate_and_vote():
    """Debate-and-Vote Pattern"""
    print("🎤 Starting debate...")
    
    # All agents argue simultaneously
    view_a = agent_perspective_a()
    view_b = agent_perspective_b()
    view_c = agent_perspective_c()
    
    # Judge decides
    print("⚖️ Judge deciding...")
    final_answer = judge_agent([view_a, view_b, view_c])
    
    return final_answer

# Usage
recommendation = debate_and_vote()
```

**How It Works:**
1. Agent A gives perspective
2. Agent B gives perspective
3. Agent C gives perspective
4. Judge agent reads all three
5. Judge decides best answer
6. Return combined wisdom

---

### Pattern 4: Pipeline Implementation

```python
def stage_1_identify(image_data):
    """Stage 1: Identify the food"""
    response = client.messages.create(
        model="claude-opus",
        system="Identify the food in this image",
        messages=[{"role": "user", "content": image_data}]
    )
    return response.content[0].text

def stage_2_nutrition(food_name):
    """Stage 2: Get nutrition info"""
    response = client.messages.create(
        model="claude-opus",
        system="Calculate nutrition for this food",
        messages=[{"role": "user", "content": f"Food: {food_name}"}]
    )
    return response.content[0].text

def stage_3_comparison(nutrition):
    """Stage 3: Compare to goals"""
    response = client.messages.create(
        model="claude-opus",
        system="Compare nutrition to daily goals",
        messages=[{"role": "user", "content": f"Nutrition: {nutrition}"}]
    )
    return response.content[0].text

def pipeline_process(image_data):
    """Pipeline Pattern - Sequential Processing"""
    print("🏭 Starting pipeline...")
    
    # Stage 1
    print("Stage 1: Identifying food...")
    food = stage_1_identify(image_data)
    
    # Stage 2 (receives output from Stage 1)
    print("Stage 2: Getting nutrition...")
    nutrition = stage_2_nutrition(food)
    
    # Stage 3 (receives output from Stage 2)
    print("Stage 3: Comparing to goals...")
    comparison = stage_3_comparison(nutrition)
    
    return comparison

# Usage
result = pipeline_process(image_data)
```

**How It Works:**
1. Input goes to Stage 1
2. Stage 1 output → Stage 2 input
3. Stage 2 output → Stage 3 input
4. Stage 3 produces final output
5. Like assembly line

---

## Part 5: How Agent Selection Works

### LLM-Based Agent Selection

The orchestrator can ask Claude to decide which agents to use:

```python
def smart_orchestrator(user_request, available_agents):
    """Orchestrator uses LLM to decide which agents to use"""
    
    decision = client.messages.create(
        model="claude-opus",
        system="""You are an orchestrator. Given a user request,
        decide which agents to use from: analyze, nutrition, recommendation.
        
        Return JSON: {"agents": ["agent_name", ...]}""",
        messages=[{"role": "user", "content": user_request}]
    )
    
    # Parse which agents to use
    agents_to_use = json.loads(decision.content[0].text)["agents"]
    
    results = {}
    
    # Call only needed agents
    if "analyze" in agents_to_use:
        results["analyze"] = analyze_food(...)
    if "nutrition" in agents_to_use:
        results["nutrition"] = get_nutrition(...)
    if "recommendation" in agents_to_use:
        results["recommendation"] = get_recommendations(...)
    
    return results

# Usage
if user_request == "Is this food healthy?":
    # Orchestrator decides to use: analyze + nutrition + recommendation
    results = smart_orchestrator(user_request)
    
if user_request == "What's the name of this food?":
    # Orchestrator decides to use: only analyze
    results = smart_orchestrator(user_request)
```

---

## Part 6: Workflow API (Advanced Multi-Agent)

### Using Claude's Workflow API

Claude provides a `Workflow` tool for sophisticated multi-agent orchestration:

```python
# Define a workflow script
workflow_script = """
export const meta = {
    name: 'food-analysis-workflow',
    description: 'Analyze food and provide recommendations',
    phases: [
        { title: 'Analysis', detail: 'identify food' },
        { title: 'Nutrition', detail: 'calculate macros' },
        { title: 'Recommendation', detail: 'suggest alternatives' }
    ]
}

// Phase 1: Analyze
phase('Analysis')
const analysis = await agent('Identify this food: [image]', {
    label: 'analyze-food',
    schema: FoodAnalysisSchema
})

// Phase 2: Get Nutrition
phase('Nutrition')
const nutrition = await agent(
    `Calculate nutrition for ${analysis.food_name}`,
    {
        label: 'get-nutrition',
        schema: NutritionSchema
    }
)

// Phase 3: Get Recommendation
phase('Recommendation')
const recommendation = await agent(
    `Recommend alternative to ${analysis.food_name}`,
    {
        label: 'get-recommendation',
        schema: RecommendationSchema
    }
)

return {
    analysis: analysis,
    nutrition: nutrition,
    recommendation: recommendation
}
"""

# Run workflow
result = client.workflow.run(workflow_script)
```

---

## Part 7: Single vs Multi-Agent Comparison

### Single Agent (Simple)

**Pros:**
- Easy to understand
- Single point of failure is clear
- Lower cost (one API call)
- Faster (no coordination)

**Cons:**
- Agent must know everything
- Poor quality (generalist)
- Hard to specialize
- Hard to parallelize

**Code:**
```python
response = client.messages.create(
    model="claude-opus",
    messages=[{
        "role": "user",
        "content": "Analyze this food photo, get nutrition, and recommend alternatives"
    }]
)
```

### Multi-Agent (Complex but Better)

**Pros:**
- Each agent specializes
- Better quality
- Can parallelize
- Easy to debug
- Easy to add more agents

**Cons:**
- More complex
- More API calls (more cost)
- Slower (coordination overhead)
- Need orchestration logic

**Code:**
```python
# Multiple specialized agents
analysis = analyze_agent(image)
nutrition = nutrition_agent(analysis)
recommendation = recommendation_agent(nutrition)

result = combine_results(analysis, nutrition, recommendation)
```

---

## Part 8: When to Use Each Pattern

| Pattern | Use Case | Example |
|---------|----------|---------|
| **Orchestrator-Worker** | Independent parallel tasks | Food analysis (analyze + nutrition + recommend) |
| **Generator-Critic** | Quality control needed | Review health recommendations |
| **Debate-and-Vote** | Complex decisions | Multiple experts decide health strategy |
| **Pipeline** | Sequential processing | Photo → identify → lookup → compare |
| **Hierarchical** | Large-scale problems | Company-wide health program |

---

## Part 9: Real Example from NomNom

### NomNom's Meal Recommendation Workflow

```python
# This is how NomNom actually does it (Iteration 14)

class MealRecommendationWorkflow:
    
    async def orchestrate(self, user_id: int):
        """Orchestrator-Worker Pattern"""
        
        # Worker 1: Fetch user data
        user_data = await self.fetch_user_data(user_id)
        
        # Worker 2: Analyze user's eating patterns
        patterns = await self.analyze_patterns(user_data)
        
        # Worker 3: Generate meal options
        meal_options = await self.generate_meals(patterns)
        
        # Worker 4: Rank by health score
        ranked = await self.rank_by_health(meal_options)
        
        # Orchestrator combines: top 3 personalized recommendations
        return ranked[:3]

# Each "Worker" is a specialized agent:

async def fetch_user_data(user_id):
    # Call database, Claude not needed
    return db.get_user_profile(user_id)

async def analyze_patterns(user_data):
    # Agent analyzes eating patterns
    response = await claude.call(
        system="You are a nutrition analyst",
        message=f"Analyze this eating pattern: {user_data}"
    )
    return response

async def generate_meals(patterns):
    # Agent generates creative meal ideas
    response = await claude.call(
        system="You are a meal planner",
        message=f"Generate 10 meal ideas for: {patterns}"
    )
    return response

async def rank_by_health(meals):
    # Agent ranks by health score
    response = await claude.call(
        system="You are a health scorer",
        message=f"Rank these meals by health: {meals}"
    )
    return response
```

**Result:** 67% faster recommendations + better quality (specialized agents)

---

## Part 10: Step-by-Step Implementation Guide

### Step 1: Define Your Schemas (5 min)

```python
from pydantic import BaseModel

# Define what each agent receives and returns
class AgentASchema(BaseModel):
    input_field: str
    output_field: str
```

### Step 2: Write System Prompts (10 min)

```python
AGENT_A_PROMPT = """You are specialized in X. Do Y. Return JSON with Z."""
AGENT_B_PROMPT = """You are specialized in A. Do B. Return JSON with C."""
```

### Step 3: Create Agent Functions (15 min)

```python
def agent_a(input_data):
    response = client.messages.create(
        model="claude-opus",
        system=AGENT_A_PROMPT,
        messages=[{"role": "user", "content": input_data}]
    )
    return response.content[0].text
```

### Step 4: Choose a Pattern (5 min)

Decide: Orchestrator-Worker? Generator-Critic? Pipeline?

### Step 5: Build Orchestrator (15 min)

```python
def orchestrate(input_data):
    result_a = agent_a(input_data)
    result_b = agent_b(result_a)
    result_c = agent_c(result_b)
    return combine_results(result_a, result_b, result_c)
```

### Step 6: Test & Debug (10 min)

```python
result = orchestrate(test_data)
assert result is not None
assert all(field in result for field in expected_fields)
```

---

## Part 11: Common Mistakes

### ❌ Mistake 1: Agents Not Specialized
```python
# BAD - agent does everything
agent("Analyze food, get nutrition, make recommendation")
```

```python
# GOOD - each agent specializes
analyze_agent("Analyze food")
nutrition_agent("Get macros")
recommendation_agent("Suggest alternatives")
```

### ❌ Mistake 2: Ignoring Agent Order
```python
# BAD - recommendation before analysis
recommendation = recommend_agent(None)  # No food data!
analysis = analyze_agent(image)
```

```python
# GOOD - correct order
analysis = analyze_agent(image)
nutrition = nutrition_agent(analysis)
recommendation = recommend_agent(nutrition)
```

### ❌ Mistake 3: No Error Handling
```python
# BAD - crashes if agent fails
result = agent_call()
next_agent(result)
```

```python
# GOOD - handles failures
try:
    result = agent_call()
except AgentError:
    log("Agent failed, using fallback")
    result = fallback_data
next_agent(result)
```

---

## Summary Table

| Aspect | Single Agent | Multi-Agent |
|--------|------------|------------|
| Complexity | Simple | Complex |
| Quality | Fair | Excellent |
| Speed | Fast | Medium |
| Cost | Low | Medium |
| Specialization | Generic | Expert |
| Debugging | Easy | Medium |
| Scalability | Limited | Excellent |

---

## Next Steps for Your Friends

1. **Start Simple** — Single agent that works
2. **Add Specialization** — Split into 2 agents
3. **Choose Pattern** — Pick Orchestrator-Worker
4. **Test Each Agent** — Verify individually
5. **Test Integration** — Verify they work together
6. **Optimize** — Improve prompts, add more agents

---

**Now you can build sophisticated multi-agent systems!** 🤖🤖🤖
