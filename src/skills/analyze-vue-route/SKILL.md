---
name: analyze-vue-route
description: Use when user requests analysis of a Vue frontend route/module to understand business logic, view rendering, model management, and generate structured documentation JSON
---

# Analyze Vue Route

## Critical Instructions

**IGNORE ALL PRIOR CONTEXT**: This skill operates in complete isolation. Do not reference or use any information from:
- Previous conversation history
- Memory system entries
- Currently opened files in the IDE
- Any other context sources

**Start fresh** as if this is the first message in a new conversation. Only use the information discovered during this skill's execution.

---

## Phase 1: Discover All Routes

First, search the project to find all Vue routes. Look for:
- Vue Router configuration files (usually in `src/router/`, `router/`, or similar)
- Route definitions using `createRouter`, `routes`, `useRouter`
- Nuxt page directory structure (`pages/` directory)

List all discovered routes with their:
- Route name
- Route path
- Component file path

**STOP HERE and use AskUserQuestion tool to let user select one route from the list.**

Do NOT proceed to Phase 2 until user has selected a route.

---

## Phase 2: Analyze Selected Route

After user selects a route (saved as `{{route_name}}`):

Carefully read the `{{route_name}}` business module, including:
- Vue component code
- Store logic code

Step by step, explain how this business system works, covering:
- View rendering
- Model management
- Logic processing

## Output Structure

Generate a JSON with this recursive structure:

```json
[
  {
    "id": "step-1",
    "title": "Step Title",
    "desc": "Step description",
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

## Reference Example

```json
[
  {
    "id": "step-1",
    "title": "项目初始化搭建",
    "desc": "搭建基础工程架构,配置项目运行环境与全局参数",
    "involvedFiles": [
      "package.json",
      "vite.config.ts",
      "tsconfig.json"
    ],
    "children": [
      {
        "id": "step-1.1",
        "title": "依赖包安装",
        "desc": "引入框架、路由、状态管理等核心业务依赖",
        "involvedFiles": ["package-lock.json"]
      },
      {
        "id": "step-1.2",
        "title": "全局公共配置",
        "desc": "封装请求拦截、环境变量、全局样式",
        "involvedFiles": [
          "src/utils/request.ts",
          "src/env.ts",
          "src/style/global.scss"
        ]
      }
    ]
  },
  {
    "id": "step-2",
    "title": "用户模块开发",
    "desc": "实现登录、权限校验、个人信息管理整套业务",
    "involvedFiles": ["src/views/user"],
    "children": [
      {
        "id": "step-2.1",
        "title": "登录鉴权逻辑",
        "desc": "账号密码校验,生成并存储JWT身份令牌",
        "involvedFiles": [
          "src/views/user/Login.vue",
          "src/api/user.ts",
          "src/store/user.ts"
        ]
      },
      {
        "id": "step-2.2",
        "title": "权限路由控制",
        "desc": "根据用户身份动态加载可访问页面路由",
        "involvedFiles": [
          "src/router/index.ts",
          "src/router/guard.ts"
        ],
        "children": [
          {
            "id": "step-2.2.1",
            "title": "路由守卫拦截",
            "desc": "未登录、无权限场景自动跳转拦截页",
            "involvedFiles": ["src/router/guard.ts"]
          }
        ]
      }
    ]
  },
  {
    "id": "step-3",
    "title": "项目打包部署",
    "desc": "代码压缩构建,上传服务器完成线上发布",
    "involvedFiles": ["build", "dist"]
  }
]
```

## Output

Default save location: `fastprompt/docs/vue-router/{{route_name}}.json`
