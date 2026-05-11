# 知识图谱导航器升级计划（plan.md）

本文基于当前仓库配置（Vite + TypeScript + TailwindCSS，依赖 React / ReactFlow / Zustand）制定升级方案，并给出一条可落地的演进路径：在不牺牲现有开发体验的前提下，将产品升级为「支持创建并文件夹式管理多个知识图谱，且彻底修复节点连线功能缺陷」的新版本。

> 重要说明：当前项目技术栈为 React（见 [package.json](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/package.json)），而下文第 5/6/9 章按需求提供 Vue/Pinia/Jest+Vue Test Utils 的组件与 Store 示例结构。实施时可二选一：  
> - **方案 A（推荐，低成本）**：继续使用 React + Zustand + ReactFlow，仅在“文件命名/示例”层面做等价映射（`.vue` → `.tsx`，Pinia → Zustand slice/Store）。  
> - **方案 B（重构型）**：迁移到 Vue3 + Pinia + 对等的图编辑库（或自研渲染层）。  
> 两条路线的数据模型、接口与连线引擎重构原则一致；差异集中在 UI 层与状态管理实现。

---

## 1. 需求背景与目标

### 1.1 当前仅支持单知识图谱的局限

- **数据维度单一**：目前应用启动后默认只操作一份 nodes/edges（单画布、单状态），无法在多个主题/项目之间切换与隔离。
- **管理能力缺失**：缺少“集合/目录”概念，用户无法用文件夹组织图谱，导致图谱规模增大后检索困难、复用困难、权限/共享难扩展。
- **可演进性差**：单图谱数据结构一旦膨胀，会把“画布交互、持久化、导入导出、协作”等能力耦合在一起，后续功能迭代风险增大。

### 1.2 多图谱 + 文件夹管理的业务价值

- **结构化知识资产管理**：通过“文件夹 → 图谱”的组织方式，支持按业务线/项目/课程/论文等维度沉淀知识资产。
- **可复用与对比**：多图谱让同一套节点类型/关系类型在不同场景复用；支持后续跨图谱引用、对比、合并。
- **规模化与协作基础**：清晰的层级与图谱级隔离，为后续版本引入共享、权限、多人协作、版本历史打基础。
- **更强的导入导出**：可导出整个文件夹树（多图谱打包），便于备份、迁移与分享。

### 1.3 连线功能的三类缺陷（现状必须彻底修复）

- **缺陷 A：无法二次编辑**  
  已创建的边无法再次进入编辑状态（例如修改名称、颜色、类型、权重等）。
- **缺陷 B：无法命名/定义关系**  
  边仅是“连接”而不是“关系”，缺少关系语义字段（name/type/metadata），无法支撑知识图谱最核心的“关系建模”。
- **缺陷 C：节点只能连一次后即失效**  
  现有逻辑中存在“连一条边后锁死/失效”的交互或状态处理（例如把端口/handle 标记为已用、禁止再次连接，或 edges state 更新方式导致后续 onConnect 不生效）。

---

## 2. 总体技术方案

### 2.1 前端架构调整：引入图谱列表、文件夹树组件、图谱级状态隔离

**现有工程约束（来自配置文件）**

- 构建工具：Vite（见 [vite.config.ts](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/vite.config.ts)），默认端口 5173、host=true，适合本地调试与未来接入 API 代理。
- 语言与严格度：TypeScript strict（见 [tsconfig.json](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/tsconfig.json) / [tsconfig.app.json](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/tsconfig.app.json)），需要在数据模型、Store、组件 props 处保持强类型与无 unused。
- 样式：TailwindCSS（见 [tailwind.config.js](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/tailwind.config.js) / [postcss.config.js](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/postcss.config.js)），可快速搭建文件夹树/列表/侧边栏 UI。
- 图编辑基础：reactflow（见 [package.json](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/package.json)）。
- 状态管理：zustand（见 [package.json](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/package.json)）。

**架构目标**

- 增加“左侧资源区”：FolderTree（文件夹树）+ GraphList（图谱列表）。
- 中间为 GraphCanvas（画布），右侧为 EdgeEditor（边属性编辑面板/浮层）。
- “图谱级状态隔离”：切换图谱时 nodes/edges/selection/undo 栈完全隔离，避免状态串扰。

**关键工程策略**

- 引入统一的 `storage` 抽象层：支持 LocalStorage/IndexedDB（前期）与 REST API（后期）双实现，避免 UI 与持久化耦合。
- 引入 `graphId` 作为所有画布操作的主上下文，UI 事件一律显式携带 graphId。

### 2.2 数据模型变更：Graph、Folder、Node、Edge 四张表/接口

为支持“嵌套文件夹 + 图谱-文件夹多对一关系”，设计四类实体（可对应后端数据库表、前端 IndexedDB object store、或 JSON 文档结构）。

**Folder**

- `id: string`
- `name: string`
- `parentId: string | null`（支持嵌套）
- `order: number`（同级排序）
- `createdAt: string`
- `updatedAt: string`

**Graph**

- `id: string`
- `folderId: string`（多对一：多个 graph 属于一个 folder）
- `name: string`
- `thumbnail?: string`（可选：缩略图 base64 或 URL）
- `createdAt: string`
- `updatedAt: string`

**Node**

- `id: string`
- `graphId: string`
- `type: string`（节点类型，如概念/人物/组织/事件）
- `label: string`
- `position: { x: number; y: number }`
- `data: Record<string, unknown>`（业务扩展字段）
- `ports: Array<{ id: string; name: string; direction: 'in' | 'out' }>`（端口，支撑多入口/多出口）
- `createdAt: string`
- `updatedAt: string`

**Edge**

- `id: string`
- `graphId: string`
- `sourceNodeId: string`
- `sourcePortId: string`
- `targetNodeId: string`
- `targetPortId: string`
- `name: string`（关系名，如“属于/导致/引用”）
- `type: string`（关系类型枚举/字符串）
- `weight?: number`
- `color?: string`
- `thickness?: number`
- `createdAt: string`
- `updatedAt: string`

**接口层面的约束（强类型/一致性）**

- 所有写操作必须校验 `graphId` 一致性：Node/Edge 不允许跨图谱引用。
- 删除 Folder 时，需明确级联策略：  
  - 推荐：Folder 删除前需为空；或提供“递归删除/移动到回收站”。
- 删除 Graph 时，级联删除其 nodes/edges（或进入回收站）。

### 2.3 连线引擎重构：可编辑曲线/路由 + 双击编辑边属性 + 移除“一条边即锁定”逻辑

**渲染与交互目标**

- 采用可编辑贝塞尔曲线（Bezier）或 orthogonal（折线/直角）路由。
- 边支持属性编辑：双击边或选中边后编辑（名称、类型、权重、颜色、粗细等）。
- 支持同一节点多入口/多出口（通过 ports/handles 实现）。
- 支持边删除与重连（edge update / reconnect）。
- **彻底移除**“连接一次后锁定/失效”的旧逻辑：不再把节点/端口设置为一次性可用。

**实现路线（与现有 ReactFlow 对齐）**

- 自定义 Edge Type：基于 ReactFlow 的 BezierEdge 进行二次封装，增加 label 渲染与命中区域（便于点击/双击）。
- 开启/实现 `onEdgeUpdate`, `onEdgeUpdateStart`, `onEdgeUpdateEnd`，允许拖动端点重连。
- 连接校验使用 `isValidConnection`：只校验业务规则（例如不允许自环、可选的重复边策略），不做“一次性锁定”。
- 选边编辑：  
  - 单击选边，弹出 EdgeEditor 浮层/侧边栏；  
  - 双击边中段进入编辑模式（直接聚焦 name 输入）。

**曲线绘制与效果增强（按需求点名）**

- 渲染层可选：`d3-shape` 生成曲线路径，或 `roughjs` 做手绘风格；二者都可用于自定义 edge path。  
  - 若继续使用 ReactFlow：将生成的 path 注入自定义 edge 的 `d` 属性。
- orthogonal 路由：可实现简化版“水平-垂直-水平”折线，节点移动时实时重算拐点。

---

## 3. 任务拆解与优先级

### 3.1 P0：创建新数据模型并写迁移脚本，保证老数据无损升级

- 定义 Folder/Graph/Node/Edge 的 TypeScript 类型与校验器（zod/自研校验均可）。
- 引入存储层接口（Repository）：`FolderRepo/GraphRepo/NodeRepo/EdgeRepo`，并实现：
  - 本地持久化（IndexedDB 优先，LocalStorage 兜底）
  - 未来可替换的 HTTP 实现（对接第 4 章 API）
- 编写迁移脚本：从“旧单图谱 JSON（nodes/edges）”迁移到“默认文件夹 + 默认图谱 + 新 nodes/edges（含 ports）”。
- 增加迁移后的校验：节点数、边数一致；边的 source/target 均存在；ports 自动补齐。

### 3.2 P0：实现文件夹 CRUD 与拖拽移动

- FolderTree：支持新建/重命名/删除（含约束）/展开折叠。
- 支持拖拽移动 Folder（调整 parentId 与 order），并支持拖拽 Graph 到 Folder。
- 右键菜单：新建子文件夹、新建图谱、重命名、删除。

### 3.3 P0：实现图谱 CRUD 与绑定到文件夹

- GraphList：展示当前选中文件夹下的图谱（名称 + 缩略图）。
- 图谱新建/重命名/删除/复制。
- 切换图谱时：加载该图谱 nodes/edges 到画布 Store，并清空 selection/undo 栈。

### 3.4 P0：节点与边的新增、删除、修改接口，支持边属性持久化

- 节点：新增（含默认 ports）、删除（级联删除相关 edges）、修改（位置/label/data/ports）。
- 边：新增（含端口绑定与默认属性）、删除、修改属性、重连（更新 source/target/port）。
- 所有变更具备持久化（本地或 API）。

### 3.5 P0：画布连线交互重写

必须支持：

- 单击选边后弹出属性编辑浮层（EdgeEditor）
- 支持同节点多出口/入口（端口/handle 多个）
- 支持边删除与重连（edge update）

具体落地项：

- 修复“节点只能连一次后即失效”：  
  - 排查并移除任何 `hasConnected` / `isUsedHandle` 之类的一次性标记；  
  - edges state 更新必须使用 ReactFlow 推荐的 change applier（避免覆盖导致事件失效）；  
  - 连接校验逻辑只做业务合法性判断。
- 增加边的可编辑属性：边创建时写入默认 name/type/color/thickness，编辑时实时写回存储。

### 3.6 P1：键盘快捷键、撤销/重做、复制/粘贴

- 快捷键：Delete 删除选中节点/边；Ctrl/Cmd+Z 撤销；Shift+Ctrl/Cmd+Z 重做；Ctrl/Cmd+C/V 复制粘贴。
- 撤销/重做：命令模式（Command Pattern），节点移动、创建、删除、边编辑、重连都必须可撤销。

### 3.7 P1：图谱与文件夹的搜索、过滤、排序

- 搜索：按名称模糊搜索文件夹/图谱；可选按更新时间排序。
- 过滤：仅显示最近编辑/收藏图谱（可选扩展字段）。

### 3.8 P2：导入/导出整个文件夹结构（含多图谱 JSON + 媒体资源压缩包）

- 导出：导出 folder tree + graphs + nodes/edges + thumbnails/媒体资源为 zip。
- 导入：校验结构、处理 id 冲突（重映射），并输出导入报告。

---

## 4. 接口定义（OpenAPI 片段）

下列为关键端点示例（REST）。若当前版本先走本地存储，可用同样的 DTO 结构，为未来接入后端做无缝替换。

### 4.1 POST /api/folders

```yaml
post:
  summary: Create folder
  requestBody:
    required: true
    content:
      application/json:
        schema:
          type: object
          required: [name, parentId]
          properties:
            name: { type: string }
            parentId: { type: string, nullable: true }
  responses:
    "200":
      description: Folder created
```

### 4.2 PATCH /api/folders/:id/move

```yaml
patch:
  summary: Move folder
  parameters:
    - in: path
      name: id
      required: true
      schema: { type: string }
  requestBody:
    required: true
    content:
      application/json:
        schema:
          type: object
          required: [parentId, order]
          properties:
            parentId: { type: string, nullable: true }
            order: { type: integer }
  responses:
    "200":
      description: Folder moved
```

### 4.3 POST /api/graphs

```yaml
post:
  summary: Create graph
  requestBody:
    required: true
    content:
      application/json:
        schema:
          type: object
          required: [folderId, name]
          properties:
            folderId: { type: string }
            name: { type: string }
  responses:
    "200":
      description: Graph created
```

### 4.4 PUT /api/graphs/:id/nodes

```yaml
put:
  summary: Replace all nodes in a graph
  parameters:
    - in: path
      name: id
      required: true
      schema: { type: string }
  requestBody:
    required: true
    content:
      application/json:
        schema:
          type: object
          required: [nodes]
          properties:
            nodes:
              type: array
              items:
                $ref: "#/components/schemas/Node"
  responses:
    "200":
      description: Nodes updated
```

### 4.5 PUT /api/graphs/:id/edges

```yaml
put:
  summary: Replace all edges in a graph
  parameters:
    - in: path
      name: id
      required: true
      schema: { type: string }
  requestBody:
    required: true
    content:
      application/json:
        schema:
          type: object
          required: [edges]
          properties:
            edges:
              type: array
              items:
                $ref: "#/components/schemas/Edge"
  responses:
    "200":
      description: Edges updated
```

---

## 5. 前端组件拆分

> 按需求给出 Vue 组件命名。继续使用 React 时可等价映射：`FolderTree.vue -> FolderTree.tsx` 等。

### 5.1 FolderTree.vue

- 递归渲染 folders 树（parentId → children）
- 支持右键菜单：新建/重命名/删除
- 支持拖拽移动：folder → folder（变更 parentId/order），graph → folder（变更 graph.folderId）

### 5.2 GraphList.vue

- 展示选中文件夹下的图谱缩略图与名称
- 支持新建/复制/重命名/删除
- 支持搜索、排序（P1）

### 5.3 GraphCanvas.vue

- 基于 SVG/Canvas 的画布：节点渲染、边渲染、事件分发
- 负责将 UI 事件（拖拽、连线、选中、双击）转发给 Store/Command

### 5.4 EdgeEditor.vue

- 边属性编辑侧边栏/浮层
- 字段：name/type/weight/color/thickness/sourcePort/targetPort
- 支持删除边、应用预设关系类型

### 5.5 GraphToolbar.vue

- 新建节点、边、保存、撤销、重做
- 显示 hasUnsavedChanges、当前图谱名称

---

## 6. 状态管理（Pinia 示例）

> 当前项目实际使用 Zustand；若保持现状，可将以下 store 划分为 Zustand 的多个 slice，并保持相同字段与 action 语义。

### 6.1 useFolderStore

- 状态：
  - `folders: Folder[]`（或树结构）
  - `currentFolderId: string | null`
- 行为：
  - `loadFolders()`
  - `createFolder(payload)`
  - `renameFolder(id, name)`
  - `deleteFolder(id)`
  - `moveFolder(id, parentId, order)`
  - `selectFolder(id)`

### 6.2 useGraphStore

- 状态：
  - `currentGraphId: string | null`
  - `nodes: Node[]`
  - `edges: Edge[]`
  - `selectedNodeId: string | null`
  - `selectedEdgeId: string | null`
  - `hasUnsavedChanges: boolean`
- 行为：
  - `loadGraph(graphId)`
  - `saveGraph()`
  - `setNodes(nodes)`
  - `setEdges(edges)`
  - `addNode(node)`
  - `updateNode(nodeId, patch)`
  - `removeNode(nodeId)`
  - `addEdge(edge)`
  - `updateEdge(edgeId, patch)`
  - `removeEdge(edgeId)`
  - `reconnectEdge(edgeId, source/target/ports)`

### 6.3 useCommandStore

- 状态：
  - `undoStack: Command[]`
  - `redoStack: Command[]`
- 行为：
  - `execute(command)`
  - `undo()`
  - `redo()`
- 约束：
  - 节点拖拽应做批量合并（例如 mouseup 时生成单个 MoveNodeCommand），避免栈膨胀

---

## 7. 连线算法细节

### 7.1 采用「端口」概念

- 每个节点可定义多个输入/输出端口（ports），端口可命名（如“因果输入/引用输出/属性输出”）。
- 端口作为连线的精确锚点：边连接的是 port，而不是仅仅 node。

### 7.2 边对象新增字段（强制）

```ts
{
  id,
  sourceNodeId,
  sourcePortId,
  targetNodeId,
  targetPortId,
  name,
  type,
  color,
  thickness
}
```

### 7.3 渲染层使用 d3-shape 或 roughjs 绘制带箭头曲线

- 使用 `d3-shape` 生成 Bezier path：  
  - 优点：控制点可控、易做动态重算、与 SVG 兼容
- 使用 `roughjs`（可选）：  
  - 优点：手绘风格；可增强可读性与差异化视觉
- 交互：双击曲线中段进入编辑模式（打开 EdgeEditor 并聚焦 name）

### 7.4 碰撞检测与动态重算

- 移动节点时动态重算 Bezier 控制点或 orthogonal 拐点，降低边重叠。
- 简化版策略（P0 可先实现）：  
  - 同一 source/target 的多条边增加不同的 curvature/offset；  
  - 节点移动时按边序号重新分配 offset。  
- 进阶策略（P1/P2）：  
  - 采样 path 与节点 bbox 做快速碰撞检测（AABB + 少量采样点），必要时提高 offset。

---

## 8. 数据迁移脚本

### 8.1 备份原单图谱 JSON

- 将旧数据（单图谱 nodes/edges）完整导出为 `backup-YYYYMMDD.json`（或存储层版本快照）。
- 备份包含：应用版本号、导出时间、nodes/edges 原始结构。

### 8.2 自动创建「默认文件夹」与「默认图谱」

- 创建 Folder：`name = "默认文件夹"`, `parentId = null`
- 创建 Graph：`name = "默认图谱"`, `folderId = 默认文件夹.id`

### 8.3 将旧 nodes/edges 写入新表，生成兼容 portId

- Node 迁移：
  - 为每个旧节点补齐 `ports`：至少生成 1 个 `in` 与 1 个 `out` 端口（如 `in-1`, `out-1`）
- Edge 迁移：
  - 将旧 edge 的 source/target 映射到 `sourceNodeId/targetNodeId`
  - `sourcePortId = out-1`, `targetPortId = in-1`
  - 若旧 edge 有 label/样式字段，则映射到 `name/color/thickness`

### 8.4 输出迁移日志与校验报告

- 迁移日志：迁移前后节点数/边数、生成 ports 数量、异常项（断边、缺失节点）。
- 校验报告：所有 edge 的端点均存在；所有 graphId 一致；可选生成 hash 便于验收对比。

---

## 9. 测试策略

> 当前项目尚未引入测试依赖（见 [package.json](file:///c:/Users/%E8%90%BD%E5%8D%87/Desktop/knowledge_graph/package.json)）。本章描述目标测试体系；实施时可按技术栈选择 Jest/Vitest、Vue/React 对应测试工具。

### 9.1 单元测试：Jest + Vue Test Utils（需求指定）

- 覆盖范围：
  - stores：useFolderStore/useGraphStore/useCommandStore 的核心行为与边界条件
  - utils：迁移脚本、id 生成、连线校验、路由/曲线计算
  - 组件：关键 props/emit（FolderTree、GraphList、EdgeEditor）
- 关键断言：
  - moveFolder 后树结构正确、order 正确
  - updateEdge 后属性持久化 payload 正确
  - undo/redo 对 nodes/edges 的恢复一致

### 9.2 集成测试：Cypress

- 端到端用例（必须跑通）：
  1) 新建文件夹  
  2) 新建图谱  
  3) 拖拽节点  
  4) 连接两节点  
  5) 编辑边名称  
  6) 刷新页面后数据不丢失
- 附加用例（针对连线缺陷回归）：
  - 同一节点连续连出多条边（≥5）均成功
  - 选中边后可修改颜色/粗细并持久化
  - 删除边后可再次从同端口连线（不失效）

### 9.3 性能基准

- 基准数据：1000 节点 + 1500 边
- 指标：
  - 画布初次渲染 < 600 ms
  - 拖拽帧率 ≥ 50 fps
- 方法：
  - 记录首次渲染耗时（performance.now）
  - 拖拽期间采样 requestAnimationFrame 间隔
  - 对 edge path 计算做 memoization 与增量更新

---

## 10. 交付物与验收标准

### 10.1 plan.md 本身（即本文档）

- 本文作为升级指导与验收依据，后续实现按章节逐项对齐。

### 10.2 源代码 PR

- CI 必须通过：
  - build 成功
  - lint 0 错误
  - 测试覆盖率 ≥ 80%

### 10.3 更新后的 README

- 描述新能力：多图谱、文件夹管理、边属性编辑、重连
- 附新功能截图与 gif 演示（文件夹拖拽、边编辑、刷新持久化）

### 10.4 线上演示环境与验收 checklist

- 文件夹：可创建 ≥3 层嵌套文件夹
- 图谱：同文件夹下可创建 ≥10 个图谱
- 连线：任一节点可连出 ≥5 条不同边，且边可二次编辑名称与颜色
- 持久化：刷新浏览器后图谱、文件夹、边属性 100% 还原

