---
name: analyze-vue-route
description: Use when user requests analysis of a Vue frontend route/module to understand business logic, view rendering, model management, and generate structured documentation JSON
---

# Analyze Vue Route

## Overview

Analyze a Vue frontend route/module's code structure and business logic, generating a detailed step-by-step JSON document explaining the system's operation. This skill dynamically adapts to any Vue project structure.

## When to Use

- User requests analysis of a specific frontend route/module
- User wants to understand business logic flow in a Vue application
- User needs documentation for a specific route/module

## Parameters

- `{{route_name}}` - The frontend route name to analyze (e.g., "user", "dashboard", "sidebar")

## Workflow

### Step 0: Project Structure Discovery

Before analyzing, dynamically discover the project's structure:

```
1. Detect package manager (package.json → npm/yarn/pnpm)
2. Locate source directory (src/, src/webview/, etc.)
3. Find router configuration files:
   - Search patterns: **/router/**/*.{ts,js}, **/routes.{ts,js}, **/router.{ts,js}
   - Common locations: src/router/, src/routes/, router/
4. Identify views/pages directory:
   - Search patterns: **/views/**/*.vue, **/pages/**/*.vue
5. Locate stores directory:
   - Search patterns: **/stores/**/*.{ts,js}, **/store/**/*.{ts,js}
6. Find composables/hooks directory:
   - Search patterns: **/composables/**/*.{ts,js}, **/hooks/**/*.{ts,js}
7. Identify API directory:
   - Search patterns: **/api/**/*.{ts,js}, **/services/**/*.{ts,js}
8. Detect state management:
   - Check for Pinia: import { defineStore } from 'pinia'
   - Check for Vuex: import { createStore } from 'vuex'
```

### Step 1: Route Confirmation

1. Parse the `{{route_name}}` parameter from user input
2. Search for route-related files using discovered project structure:
   - Router configuration files
   - Vue components matching route name in views/pages directories
   - Related stores, APIs, composables
3. Present found route information to user for confirmation
4. If route not found, list available routes and ask user to select

### Step 2: Code Analysis

After user confirms the route, perform comprehensive analysis:

#### 2.1 Entry Point Analysis
- Identify the main Vue component for the route
- Analyze the component's entry file (main.ts, App.vue, index.vue)
- Document the component registration and mounting process
- Identify any route guards or middleware

#### 2.2 View Rendering Analysis
- Analyze template structure and UI components
- Identify child components and their relationships
- Document props passing and event handling
- Analyze conditional rendering (v-if, v-show)
- Analyze list rendering (v-for)
- Document slot usage
- Identify any UI framework components (Element Plus, Ant Design Vue, etc.)

#### 2.3 State Management Analysis
- Identify Pinia/Vuex stores used
- Analyze state definitions (ref, reactive, store state)
- Document getters and computed properties
- Analyze actions and mutations
- Document state flow and dependencies
- Identify cross-module state interactions

#### 2.4 Logic Processing Analysis
- Analyze composables and hooks usage
- Document lifecycle hooks (onMounted, onUnmounted, onCreated, etc.)
- Analyze watchers and their triggers
- Document methods and event handlers
- Analyze API calls and data fetching patterns
- Identify any business logic abstraction layers

#### 2.5 Communication Analysis
- Document component communication (props, emits, provide/inject)
- Analyze inter-module communication patterns
- Document message passing patterns
- Identify any event bus or global event handling

#### 2.6 Route-Specific Analysis
- Document route parameters and query handling
- Analyze navigation guards (beforeEnter, beforeEach)
- Document dynamic route matching
- Identify lazy loading patterns

### Step 3: Generate JSON Structure

Generate a JSON document with the following recursive structure:

```json
[
  {
    "id": "step-1",
    "title": "Step Title",
    "desc": "Step description explaining the purpose",
    "involvedFiles": ["path/to/file1.vue", "path/to/file2.ts"],
    "children": [
      {
        "id": "step-1.1",
        "title": "Sub-step Title",
        "desc": "Sub-step description",
        "involvedFiles": ["path/to/file.vue"],
        "children": []
      }
    ]
  }
]
```

#### JSON Structure Guidelines:
- Each step should have a unique `id` (step-1, step-1.1, step-1.1.1)
- `title` should be concise (max 20 characters recommended)
- `desc` should explain WHAT and WHY
- `involvedFiles` should use relative paths from project root
- Use `children` for nested sub-steps
- Steps should follow logical execution order

### Step 4: User Confirmation & Save

1. Display generated JSON to user
2. Ask for confirmation or modifications
3. After confirmation, ask user for save location (default: `docs/vue-router/{{route_name}}.json`)
4. Create the directory if it doesn't exist
5. Save the JSON file

## Example Usage

```
User: /analyze-vue-route user

Assistant: Discovering project structure...
- Source directory: src/
- Router config: src/router/index.ts
- Views directory: src/views/
- Store: Pinia detected at src/stores/

Found route-related files for "user":
- src/views/user/index.vue (main component)
- src/views/user/components/UserForm.vue
- src/stores/user.ts
- src/api/user.ts
- src/composables/useUser.ts

Do you want me to analyze the "user" route?

User: Yes

[... performs analysis ...]

[Displays generated JSON]

User: Confirm

Assistant: Where should I save this file? (default: docs/vue-router/user.json)

User: Use default

[Saves to docs/vue-router/user.json]
```

## Analysis Template

When analyzing, follow this systematic approach:

```
1. Project Discovery
   - Detect project structure
   - Identify key directories

2. Entry & Initialization
   - Main entry file
   - Component mounting
   - Route registration
   - Initial state setup

3. View Layer
   - Template structure
   - UI components
   - Conditional/list rendering
   - Props and events

4. State Layer
   - Store initialization
   - Reactive data
   - Computed values
   - State mutations

5. Logic Layer
   - Lifecycle hooks
   - Event handlers
   - Watchers
   - Composables

6. Data Layer
   - API calls
   - Data transformation
   - Error handling

7. Communication Layer
   - Parent-child communication
   - Cross-module communication
   - Event handling

8. Cleanup & Disposal
   - Event unsubscription
   - Resource cleanup
   - Memory management
```

## Dynamic Discovery Commands

Use these commands to discover project structure:

```bash
# Find router files
find . -type f \( -name "router.ts" -o -name "routes.ts" -o -name "index.ts" \) -path "*/router/*" 2>/dev/null

# Find views/pages
find . -type d \( -name "views" -o -name "pages" \) 2>/dev/null

# Find stores
find . -type f -name "*.ts" -path "*/store*" 2>/dev/null

# Detect Pinia
grep -r "defineStore" --include="*.ts" --include="*.js" . 2>/dev/null

# Find Vue files for route
find . -type f -name "*.vue" -path "*{{route_name}}*" 2>/dev/null
```

## Output

Default save location: `fastprompt/docs/vue-router/{{route_name}}.json`

User can specify a custom path when confirming the save.
