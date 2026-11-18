> 来源：读 D:\data-agent（Python/FastAPI）项目时整理的笔记。
> Java 背景看 Python 项目分层，最大的困惑不是"看不懂代码"，而是"不知道这些目录对应我熟悉的什么"。

# DO / DTO / BO / VO / DAO：Java 分层惯例在 Python 里的对照

## 一张表说清

| 角色 | Java 惯例叫法 | Python 项目对应物 | 一句话职责 | 实践中常见度 |
| --- | --- | --- | --- | --- |
| **DO / PO** | `@TableName` + `@TableField`（MyBatis-Plus）或 `@Table` + `@Column`（JPA） | `models/`（SQLAlchemy 声明式模型） | 映射数据库表和字段，只活在持久层 | 必备，省不掉 |
| **DTO** | Request/Response DTO + `@Valid` + Bean Validation | `api/schemas/`（Pydantic） | 接口出入参 + 校验 | 基本必备 |
| **BO** | Business Object | `entities/`（纯 dataclass） | service 层内部业务逻辑载体 | 最常省略；仅重业务系统（DDD / 计费 / 风控）才认真建 |
| **VO** | View Object | ❌ 常见做法：不建，直接返回 DTO / dict | 面向前端的展示对象（脱敏、裁剪） | 中大型项目有；小项目与 DTO 合并 |
| **Converter** | MapStruct（编译期生成）/ `BeanUtils.copyProperties` | `mappers/`（手写函数） | DO ↔ DTO/BO 互转 | Java 靠注解隐式生成；Python 通常显式手写或用 `model_validate` |
| **DAO** | MyBatis Mapper 接口 + XML / Spring Data Repository | `repositories/`（按数据源分子包） | 持久化操作封装 | 必备；薄到只剩接口继承也很常见 |

## 逐项展开

### 1. DO/PO：SQLAlchemy 模型就是 DO

Java 里一堆注解干的事，SQLAlchemy 用类型注解一行搞定：

```python
# models/table_info.py —— 等价于 @TableName("table_info") 的实体类
class TableInfo(Base):
    __tablename__ = "table_info"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
```

区别在于习惯：Java 的实体喜欢贫血 + 全字段 getter/setter；SQLAlchemy 模型天然贫血，没人会为它生成 toString/hashCode，需要时直接序列化。

### 2. DTO：Pydantic 一个顶三个

Pydantic 的 `BaseModel` 同时替代了 **DTO + Bean Validation + Jackson 序列化** 三件套，还白送 OpenAPI 文档生成：

```python
# api/schemas/table_info.py —— 等价于 Request DTO + @NotBlank + @Size
class TableInfoCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
```

校验失败自动 422、`from_attributes` 一行完成 DO→DTO 转换——这是 Python 项目里 Converter 经常消失的直接原因。

### 3. BO：Python 的答案通常是 dataclass，或者干脆不要

data-agent 里 `entities/` 放的是纯 dataclass：不带表映射、不带校验，纯粹给业务层搬运状态。这是最"Java 味"的一层——大多数 CRUD 项目用不上它，一旦出现说明业务真的复杂了（多表聚合、领域规则、跨服务编排）。

### 4. VO：中小项目的现实是不建

VO 存在的意义是**脱敏和裁剪**（手机号打码、列表页不返回全文）。接口少的时候，DTO 加 `exclude` 或 response_model 选字段就够了；接口多了、同一个 DTO 要服务多种视图时，才值得拆 VO。

### 5. Converter：从"注解魔法"回到"显式函数"

Java 用 MapStruct 在编译期生成转换代码，本质上是在绕 Java 没有动态属性的语言限制。Python 里这一步轻得不像一层：

```python
# mappers/table_info_mapper.py
def to_response(entity: TableInfo) -> TableInfoResponse:
    return TableInfoResponse.model_validate(entity)
```

只有字段名对不上、需要聚合多个来源时，手写 mapper 函数才有存在感。

### 6. DAO：Repository 模式，按数据源分家

data-agent 的 `repositories/` 下按 `mysql/` `es/` `qdrant/` 分子包——这正是 DAO 层最有价值的地方：**把"数据从哪来"从业务代码里藏掉**。service 只面向 `TableInfoRepository.get(id)`，至于底层是 SQL、ES 还是向量库，它不关心。

## 心法总结

1. **概念是防御复杂度的工具，不是义务。** DO/DTO 必备，BO/VO 按需出现——Java 社区的仪式感是类型系统和大型协作逼出来的，Python 社区更务实：够用就走。
2. **Pydantic 吃掉了 DTO + 校验 + 序列化 + 一半的 Converter**，这是两个生态分层看起来不对称的最大原因。
3. **判别一个 Python 项目要不要某层，看变化方向**：视图经常变→拆 VO；业务规则重→建 BO；数据源可能换→留 Repository。都不满足就删掉，目录越浅越好。

---
*私人笔记 · 小玉*
