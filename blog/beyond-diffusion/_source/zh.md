# Beyond Diffusion：视觉计算的下一步

**Maybe Astra is all you need. But what does Astra need?**

Xin Cai · December 2026

## Structure

- **Part I · The Present** — LLM 为什么让 Diffusion 更重要？（01–05）
  - 01 Astra 时刻 / *The Astra Moment*
  - 02 CPU 与 GPU / *CPU vs. GPU*
  - 03 代码、图形学与生成 / *Code, Graphics, and Diffusion*
  - 04 结构化条件与可控生成 / *Strong Conditioning*
  - 05 少步生成 / *Few-step Generation*

- **Part II · The Transition** — 理解与生成如何共同进化？（06–08）
  - 06 从状态到画面 / *Diffusion as a Realizer*
  - 07 理解与生成 / *Understanding and Generation*
  - 08 从反馈到学习 / *From Feedback to Learning*

- **Part III · The Future** — Beyond Diffusion 究竟意味着什么？（09–12）
  - 09 视觉模型与世界状态 / *Visual Models and World State*
  - 10 世界表示 / *World Representation*
  - 11 通用视频模拟器 / *Toward a General Video Simulator*
  - 12 计算的价值 / *Value of Computation*
- 结语 / 参考文献 / 讨论

当我们还在争论视觉生成模型究竟应该预测 $\epsilon$、$v$ 还是 $x_0$ 的时候，Astra 已经写下了第一行代码。

过去几年，关于视觉生成范式的讨论大多围绕着 Diffusion 与 Autoregressive 展开。我们争论离散与连续、像素与隐空间、生成质量与推理效率，却很少质疑一个更底层的假设：**一个足够聪明的模型，真的需要亲自生成每一个像素吗？**

未必。Astra 已经可以观察一段视频，推断其中的场景结构与运动关系，再通过代码把自己的理解搭建出来——物体放在哪里、相机沿着什么轨迹移动，都可以写进程序；至于每个像素该是什么颜色，交给渲染器去算就好。更进一步，Astra 还能渲染预览、检查结果、修改程序，把一个粗糙的初稿逐步推向可以交付的作品 [1][2]。当理解、构造和纠错进入同一个闭环，通用模型开始具备一种新的生成能力：即使第一遍做不好，也有机会凭借判断力，一轮一轮把它做对。

<figure class="post-film credit-first">
  <figcaption class="note">Thomas Ricouard, OpenAI · <a href="https://developers.openai.com/showcase/vesper-house" target="_blank" rel="noopener"><em>Vesper House</em></a> [2]</figcaption>
  <video controls playsinline preload="none" width="1280" height="720" aria-label="Vesper House" poster="https://developers.openai.com/showcase/vesper-house/cover.webp" src="https://cdn.openai.com/devhub/showcase/vesper-house/film-8add4ed4b96b.webm"></video>
 </figure>

既然 LLM 已经能理解场景、编写程序并调用渲染器，为什么还需要 Diffusion？

答案藏在“描述”与“实现”的落差里。在调用渲染器之前，模型得先准备好场景所需的几何、材质和运动数据，光是这一步就可能耗费大量时间与算力。一滴水撞上液面，边缘向外翻成水冠，随后碎成细小的水珠；丝绸滑过桌沿，褶皱随着受力向下传递；光穿过玻璃球，在桌面留下随光源位置变化的亮纹。描述这些现象并不难，难的是把它们全部变成准确、可执行且计算成本可接受的程序。**理解一个场景应该是什么样子，不等于已经拥有高效实现它的机制。**

还是拿那滴水来说。拍一段水滴落下的特写，Astra 可以精确指定水滴落在哪里、哪一帧撞上液面、相机怎么走；至于水冠的边缘怎样翻起、水珠怎样散开，往往有许多种物理上合理的结果。Diffusion 可以从海量视频中学习这些高频统计规律，在给定条件下自然地补全其中一种。

因此，LLM 的进步对 Diffusion 产生了两个方向相反的推力：一些过去勉强交给生成模型的任务，现在写一段程序就能做得更准；另一些任务，过去即使能生成很漂亮的画面，也因为控不住关键细节而难以落地，现在 LLM 终于能把这些要求翻译成生成器可以直接执行的条件。对一个能画好水花的模型来说，能否让水花在指定的那一帧、那个位置溅起，往往决定了这个镜头能不能用。

这也构成了本文的核心张力——标题叫 *Beyond Diffusion*，起点却是一个看似相反的判断：短期内，LLM 给出的条件越准确、生成器执行得越可靠，Diffusion 学到的视觉先验反而越能派上用场；但长期看，一旦控制接口与世界状态被成功抽离，扁平像素或隐空间上的去噪器就会退居为一层可被调度的视觉实现模块。沿着这一脉络，下文将从三个时间尺度展开讨论：

* **短期：Replace Blender。** 让生成模型接受接近图形学软件的结构化控制信号，成为 Agent 可以直接调用的视觉执行工具。
* **中期：Co-evolution。** 让理解参与生成的规划、评价与修正，再让生成过程反过来校准模型的世界表示与学习飞轮。
* **长期：Beyond Diffusion。** 重新思考连续视觉信号与世界状态应该如何表示、预测与分配算力，而不只是盲目扩大现有生成器。

**在有限的计算预算下，需要分清哪些事实必须明确控制，哪些信息需要持续保留，哪些细节可以交给模型补全。**

---

## PART I · THE PRESENT
### LLM 为什么让 Diffusion 更重要？

## 01 The Astra Moment：从单次生成到感知—行动闭环

真正值得关注的，不是模型能否单独写出一个三维场景，而是感知、推理和行动开始进入同一个工作循环。

在典型的文生视频接口里，生成从一段 prompt 开始，以一段视频结束。模型负责给出结果，用户负责判断结果是否合格；如果画面不对，用户往往只能继续增加文字描述、重新生成，生成器本身并不参与后续的检查与修正，甚至不知道上一次究竟错在哪里。现在的 Agent 可以采取另一种方式：先观察输入素材，推断场景中的对象、空间关系和运动；再把理解转化为程序、场景参数或工具调用；执行并渲染预览之后，它还能重新观察画面，检查人物是否偏离中心、主体是否被遮挡、动作是否发生得太早，并据此修改坐标、轨迹或时间参数。视觉内容不再只是一次生成的终点，而成为推理过程中可以反复检查和操作的对象。

这带来了一个重要变化：**模型开始把感知能力转化为生成能力。** 这与传统意义上的 Prompt Following 不同——Prompt Following 关注的是输入与输出之间的单次映射是否理解了指令；Agentic Generation 则是一个持续运行的闭环，关注模型能否把理解落实为可执行计划、能否看懂执行偏差，以及能否通过有效接口改变下一步行为。在同样的预算下，哪怕同一个镜头内部也可以按长处分工：人物何时转身、相机沿什么轨迹移动，写进程序就能精确控制；转身时衣服如何起皱、头发如何摆动，交给 Diffusion 根据这段动作来生成，往往更自然，也更省计算。

但看见错误只是第一步，反馈未必总能转化为有效修改。牛顿摆碰撞早了几帧，可以量出时间差，再调整初始状态与物理参数；可一张脸已经很像、神态却始终差了一点，就很难判断该改代码里的哪个变量。NVIDIA Sana 团队的[逐轮实验](https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#test-time-scaling)也显示，Fable 5.2 能把牛顿摆的碰撞时间误差控制在[一帧以内](https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#physical-dynamics)，而精细的面部特征即使经过三轮、71 次渲染修改，依然很难还原。

<figure class="post-film" id="cn-cradle">
  <video controls playsinline preload="none" width="2552" height="450" style="aspect-ratio: 2552 / 450" aria-label="牛顿摆 / Newton’s cradle" poster="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/rigid-cradle.jpg" src="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/rigid-cradle.mp4"><a href="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/rigid-cradle.mp4" target="_blank" rel="noopener">牛顿摆 / Newton’s cradle</a></video>
  <figcaption class="note"><a href="https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#physical-dynamics" target="_blank" rel="noopener">牛顿摆</a> · NVIDIA Sana<br>从左到右依次为原视频、Fable 5.2 重建、释放两球和释放三球的模拟。<br>Riccardo Ottanta · Wikimedia Commons · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a></figcaption>
 </figure>

<figure class="post-film" id="cn-face">
  <video controls playsinline preload="none" width="960" height="600" style="aspect-ratio: 960 / 600" aria-label="人脸重建 / Facial reconstruction" poster="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/rounds-tos-progress.jpg" src="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/rounds-tos-progress.mp4"><a href="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/rounds-tos-progress.mp4" target="_blank" rel="noopener">人脸重建 / Facial reconstruction</a></video>
  <figcaption class="note"><a href="https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#round-by-round" target="_blank" rel="noopener">人脸重建</a> · NVIDIA Sana<br>左侧为电影原帧，右侧依次展示 Fable 5.2 在三轮中生成的 71 次渲染结果。<br><a href="https://mango.blender.org/" target="_blank" rel="noopener"><em>Tears of Steel</em></a> © Blender Foundation · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a></figcaption>
 </figure>

真正考验控制接口的，往往是下一次修改。比如 Agent 把人物转身的时刻推迟半秒，衣服和头发的运动应该跟着顺延，而人物的身份和相机轨迹却应该保持不变。**模型不仅要看见偏差，还必须知道应该改什么，以及改动会影响什么。** 因此，感知、表示和生成接口不能分开设计；只有当视觉差异能够对应到因果解耦的可操作变量，反馈才真正有用。

---

## 02 CPU vs. GPU：通用控制流与专用视觉计算

### 2.1 从描述规律到算出画面

既然纯写代码难以穷尽微妙外观，纯靠文本生成又控不住精确碰撞，系统该如何算清分工的经济账？从压缩的角度看 Code 和 Diffusion，有两笔账要分开算：**一个镜头，描述起来可以很简单，算起来却可能很贵 [12]。** 哪怕一个足够聪明的 Agent 省掉了前九轮试错、第一遍就把程序写对了，最后这一次物理模拟和渲染还是得实打实地做。

第一笔是“描述”的账。代码之所以能写得很短，很大程度上是因为它可以复用现成的资产和引擎算法。沿用 Wang [3] 的假设，若每个像素用一个 token，一秒钟 1080p、24 帧的视频就要将近五千万个 token；而借助现成的角色模型与骨骼动作，LLM 写几行代码就能让人物按时转身，角色长什么样、关节怎样带动身体都不用再写一遍。但 Diffusion 同样在复用已有的先验——材质纹理与随动作起伏的规律早已从大量视频里沉淀进了模型权重。因此，直接拿几 KB 的 Blender 脚本和几十 GB 的模型权重比压缩率，意义不大：前者只描述了一个镜头，后者却要用来生成许多不同的镜头。假设渲染引擎、资产库和训练好的模型都已经就位，拍一个新镜头，两边各自还得补充多少增量信息？

第二笔是把描述“展开”成画面的代价。场景越复杂，物理模拟往往越费计算；而在固定分辨率、帧数、条件序列长度与采样步数的前提下，稠密 DiT 单次采样的计算量却基本不变。拍一箱积木倒在地上的镜头，十块积木和一千块积木在脚本里可能只差一个数字，刚体模拟却得逐一求解每块积木落在哪儿、和哪一块相撞。DiT 不会为每次碰撞多做一步去噪——当然，代价是画出来的两块积木也可能撞着撞着就变成了一块。单次采样的 FLOPs 回答不了“达到同样画质与控制精度时谁总成本更低”的问题；即使 LLM 能写出整套程序，里面哪些计算值得交给专门的视觉模型来做，仍然是个独立的系统问题。

### 2.2 通用智能、专用协处理器与控制接口

把 LLM 放在计算机体系结构的演进里看，它很像早期计算机中的 CPU。

CPU 的优势是通用：它能够执行各种指令、处理复杂控制流，也拥有成熟的软件生态。早期计算机甚至可以完全依靠 CPU 做纯软件渲染来生成图形和动画；问题从来不是 CPU 能不能画，而是当几何、光照、材质和物理交互带来的计算量不断叠加时，继续用通用串行计算承担所有视觉运算还划不划算。GPU 的出现不是因为 CPU 失去了计算能力，而是因为视觉计算内部有另一种规整结构：大量相对独立的运算可以并行执行。最终 GPU 并没有取代 CPU——CPU 仍然负责程序控制、任务调度和复杂逻辑，GPU 则承担适合大规模并行的计算 [4]，两者通过 OpenGL、Shader 与 CUDA 等清晰接口形成了现代计算的分工基础。

LLM 与 Diffusion 之间正浮现出一种高度相似的分工逻辑。LLM 擅长理解意图、组织知识、推理和规划，也能通过代码搭建场景、调用工具；但当任务进入高维、连续、细节密集的视觉空间时，继续依靠符号和程序逐项建模、求解和微调，通常不是最经济的方式。Diffusion 则可以看作一种面向视觉分布的专用协处理器：真实世界已经反复执行过复杂的物理与光学过程并留下了海量观测，生成模型把这部分昂贵的建模工作前移到训练阶段，将难以逐项编程的统计规律转化为条件生成问题。它未必能算准某次撞击中每颗水珠的真实轨迹，却能以更低的成本生成符合约束、视觉可信的结果——对于工程仿真，仍然需要物理求解与误差边界；对于影视镜头与内容创作，这种统计近似往往恰到好处。

**LLM 不需要因为能够写出渲染程序，就亲自承担所有渲染；正如 GPU 并没有因为 CPU 能做软件渲染而变得多余。** 高效的视觉生成不仅让单次出图快了几秒，更扩大了 Agent 在有限预算内能够反复尝试、观察和修正的任务范围。而要让通用控制流、传统图形管线与神经生成器真正协同，核心就在于划清三者的边界与控制协议。

---

## 03 Code、Graphics 与 Diffusion：三种范式的分工与产品现实

图形学最有价值的经验，是把世界分解成语义明确的变量：几何、材质、光照、相机和运动。有了分解，修改才有对象，计算才有边界。在一套混合视觉系统中，一种可行的初始分工如下（具体边界随任务精度要求与模型能力演进动态调整）：

| 需要决定的内容 | 优先考虑的机制 |
| :--- | :--- |
| 物体位置、相机轨迹、动作时刻 | 显式状态与参数化控制 |
| 已知规则下的碰撞与运动 | 物理模拟或可靠的动力学模型 |
| 人物身份、姿态与关键接触 | 持续的状态约束及结构化运动表示 |
| 皮肤、毛发、衣料与环境外观 | 学习到的条件生成先验 |
| 水、烟、布料等复杂动态 | 根据精度要求结合物理模拟与条件生成 |

### 3.1 显式结构与生成先验如何互补

Agent 的实际能力取决于它能调用什么样的下游接口。代码搭建的世界同样依赖扫描材质、环境贴图和现成资产来补充程序未曾描述的细节；生成模型则提供了另一种可泛化的来源，让 Agent 可以明确指定几何、相机、身份与动作，再把自然外观与高频细节交给视觉先验补全，而不必为每一缕发丝、每一道衣褶重新编写规则。因此，评价一个生成模型，除了看它单次能画多好，还得看 Agent 能让它改什么、改起来有多可靠。

同一个镜头里，Agent 在控制信号中指定到哪一层，决定了生成模型还要推断多少内容。如果每一帧的几何、材质和光照都已给定，剩下的纯渲染工作既可以用路径追踪近似求解渲染方程 [5]，也可以先用廉价光栅化拿到深度、法线和运动向量，再连同材质与光照交给经过少步蒸馏和量化的 Diffusion，让它充当一个高效的 **Neural Shader** [12]。反之，如果只给定部分前置条件，生成器就要参与状态变化预测。比如拍足球撞网的镜头：若模拟器给出了球网每一帧的形状，网从哪里鼓起来、何时弹回去在渲染前就已确定；若 Agent 只给出射门前的画面与足球轨迹，球网怎么动就得由模型预测。此时把射门方向从左上角改到右下角——前一种做法得重跑球网模拟；后一种做法里，球明明进了右下角，要是左上角的网先鼓了起来，一眼就穿帮了，至于网绳随后多抖几下，倒不必事先规定。

### 3.2 Perceptual Grounding 与 Perceptual Freedom

技术分工还取决于内容本身的容错属性。现实人物、真实商品和日常物理现象有大量共同经验作为参照，观众极易察觉细微的不自然；科幻场景、虚构建筑和架空世界观没有唯一的现实样本可供逐项核对，真实感更多来自内部规则的自洽。**Perceptual Grounding（感知锚定）** 描述画面在多大程度上受现实参照约束，**Perceptual Freedom（感知自由度）** 描述创作者拥有多大的选择空间。两者常常并存于同一镜头：拍一支科幻风格的产品广告，瓶身和商标必须严格对得上实物，瓶子背后的未来城市却可以凭空想象。Code-to-Video 与 Diffusion 怎样分工，很大程度上取决于画面里哪些细节必须有据可查，哪些允许自由发挥。

### 3.3 比较完整交付成本：Model Capability is not Product Capability

要公平比较两种方案的总成本，得先定义什么样的成片才算合格，再看两边从拿到剧本到交出成片各自花了多少预算。拿 NVIDIA Sana 团队的《Last Train》实验来说，六镜头剧本要求 Maya 坐着把橙子递给老人，老人接过来剥出一整条果皮。团队逐镜核对时发现，直接把剧本交给视频模型 MiniMax H3 时，画面里有老人剥橙子，却漏掉了“把橙子递过去”的关键动作。在同一篇文章的成本表里，Fable 5.2 在 Script-to-Film 任务上经过多轮迭代，累计花费至少 853 美元、耗时约 48 小时；MiniMax H3 那一栏列的是生成 768p 视频每分钟 4.80 美元的 API 单价 [6]。可如果“递橙子”这个动作不能省，单看 API 单价，我们依然不知道抽多少次卡才能让 H3 把整条片子真正做完。

<figure class="post-film">
  <video controls playsinline preload="none" width="1932" height="360" style="aspect-ratio: 1932 / 360" aria-label="Last Train · Fable 5.2 (realistic, anime) / MiniMax H3" poster="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/story-script.jpg" src="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/story-script.mp4"></video>
  <figcaption class="note"><a href="https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#script-to-film" target="_blank" rel="noopener"><em>Last Train</em></a> · NVIDIA Sana team [6]<br>同一份六镜头剧本，从左到右依次为 Fable 5.2 写实版、Fable 5.2 动画版和 MiniMax H3 版。</figcaption>
 </figure>

**模型能力不等于产品能力（Model Capability is not Product Capability）。** Benchmark 衡量模型在单点任务上的上限，产品衡量的却是用户能否在可预期的成本内稳定交付一项工作。就像商业产品广告中，用户通常需要固定商品外观、品牌标识与关键构图，再反复调整背景、光线与镜头——此时局部可编辑性、跨版本一致性、条件服从度与失败恢复机制，往往比单次抽卡的最高画质更有商业价值。这也解释了为什么视频模型即使不处在智能系统的决策中心，仍然可以成为核心产品能力：作为上游 Agent 的视觉执行引擎嵌入设计、影视与游戏管线，产品化不仅不是研究的终点，反而会把模型真正不会的硬伤暴露出来，为下一轮训练提供真实的反馈。

---

## 04 Strong Conditioning：结构化条件与因果干预

### 4.1 生成器只需要处理剩余的不确定性

“一个人走过雨夜的街道。”这句话交代了人物、天气、时间和基本动作，却留白了视频中的绝大部分连续视觉细节：雨水落在柏油、玻璃和风衣上的不同质感，湿润路面被脚步打散的霓虹倒影，以及行进中的遮挡变化。问题不在于语言绝对无法表达视觉，而在于为每一个连续细节逐项命名、编码和传输，通常不是经济的通信接口。没写进 prompt 的信息并没有从任务里消失，它必须由模型参数、外部资产或模拟过程补回来。

把编码后的目标视频记为 $X$，把相机轨迹等结构化条件记为 $C$。在相关熵有限的前提下，引入条件后平均不确定性不会增加：

$$H(X \mid C) \le H(X)$$

不过，给定文本指令 $P$ 之后，这条轨迹究竟能提供多少额外信息，取决于它的来源。如果是复原一段拍过的视频，从原片估出的相机轨迹提供了文字之外的观测证据；但如果轨迹完全由 prompt 推导生成，即 $C = f(P)$，那么条件互信息 $I(X; C \mid P) = 0$——把一句话扩写成一万行代码，也没有凭空增加关于原片机位的信息。

即便没有引入新观测，结构化条件依然有两层关键的系统价值：第一是**减少重复推理计算**，LLM 可能已经做了复杂的空间几何规划才把“绕到人物身后”变成一条避障轨迹，直接把轨迹传下去，生成器就不必每次都从文字里重新推算；第二是**锁定跨轮次创作不变量**，创作新视频时并没有唯一的原始机位需要还原，Agent 选定并存下一条轨迹后，下一轮换衣服、改光照时，镜头依然能沿着原来的路线走。Diffusion 不需要每次重新发现整个世界，它只需要在理解模型已经确定的条件下，把剩余的不确定性实现好。

### 4.2 显式时空约束与硬状态、软草图之分

跨镜头一致性同样依赖显式时空约束。回到《Last Train》递橙子的那一幕：机位从 Maya 正面切到老人侧面时，相机轨迹变了，但橙子何时离开她的手、何时到达老人手里的空间轨迹与关键时刻必须跨机位对齐；至于袖口起了几道褶皱，则应当保留给生成器发挥。

当然，条件也不是一味加得越细越好。求解准确的相机轨迹应该作为硬约束严格执行；粗糙的人体代理几何往往只适合提供大致位置与朝向——如果把不准确的手指几何也当作硬约束，**生成器越服从，错误就越稳定**。条件熵降低并不自动保证模型更容易训练或采样更快，控制接口必须让生成器学会区分哪些是必须兑现的硬状态，哪些只是供参考的软草图。

### 4.3 用干预学习可靠的控制

重建质量很高，并不意味着一个表示已经适合被控制。假设一组灯塔照片里，阳光总是从左侧照来：塔身右边较暗，既可能是背光阴影，也可能是右侧墙漆本来更深，两种解释都能拟合原来的照片。只有把光源主动移到右侧，区别才会显现——阴影和画面明暗应该随之改变，墙漆的固有反射率却应该保持不变。

拟合原照片只要求模型解释已经发生的结果，切换新光照则要求它预测一次**因果干预（Intervention）**的后果——这就是重建与可控生成之间的距离。单纯降低去噪误差，并不能自动教会 Diffusion 把材质与光照分开。如果希望模型支持独立调光与解耦编辑，数据工作的重点就不能只是收集更多单张成片，而必须构造“相机不变、材质不变、唯独光源改变”的成组干预样本，明确告诉模型：当改变某一个变量时，哪些像素应该跟着变，哪些事实必须保持。

---

## 05 Few-step Generation：让视觉生成进入推理内循环

用户只想把镜头推近一点。如果每次改动都要重新生成好几遍才能找回原来的人物和动作，那么单次生成再快，做完一条片子也未必省时。

### 5.1 可靠控制决定有效生成成本

计划正确和执行正确是两种不同的能力：模型可以正确理解“画三把椅子”却只生成两把，可以准确规划人物从左向右走却在中途换了一张脸，也可以生成很漂亮的画面却把原本没有接触的两个物体粘在一起。因此，条件服从度应当成为后训练与加速蒸馏的核心优化目标。如果在相同条件下独立重试、单次生成成本近似固定且每次尝试达标的概率恒定大于零，可以用一个简洁的关系刻画系统有效成本：

$$\text{每个可用结果的期望成本} \approx \frac{\text{单次生成成本}}{P(\text{可用} \mid \text{条件})}$$

加快采样旨在压低分子，可靠控制旨在提高分母。一个采样极快、却频繁篡改关键事实的模型，期望总成本未必低于一个稍慢但稳定服从约束的系统——生成速度决定了系统能够尝试多少次，条件服从度决定了这些尝试里有多少真正有用。

### 5.2 少步生成让画面成为推理中间态

如果一个镜头需要等待十分钟才能生成，Agent 也许只能检查一次自己的判断；如果只需要几秒钟，它就有机会比较几个候选机位、观察遮挡关系，再针对性调整光照和动作。**少步生成的深层价值不只是降低推理延迟，而是改变视觉生成在整个系统中的位置。**

当生成成本足够低（且蒸馏后的模型没有牺牲身份、几何、动作与接触一致性），视觉画面就不再只是任务链条末端的最终交付物，而可以成为推理过程中的**中间思考状态**。因此，蒸馏加速不应只追求更少的步数或单次静态画质，而应优化整个反馈闭环在给定预算下能完成多少次有效的“生成—评价—修正”。真正重要的不是把一次生成做得更快，而是让整个系统以更低的成本完成更多次有效思考。

---

## PART II · THE TRANSITION
### 理解与生成如何共同进化？

Part I 讨论的是推理期的系统分工：LLM 负责理解和规划，图形学与代码提供显式控制，Diffusion 实现难以逐项描述的视觉分布。接下来需要追问：这种分工是否只能停留在推理时的外部工具调用？还是说，理解与生成也可以在表示空间与训练过程中相互重塑？

## 06 Diffusion as a Realizer：世界表示的视觉锚点与默会知识

给定场景状态和拍摄条件，Diffusion 可以充当 **Realizer（视觉实现器）**，把 LLM 的意图与动力学模型预测的状态转化为具体的画面。一颗玻璃弹珠滚下桌沿会落在哪里，这是状态预测要回答的问题；给定弹珠的位置和环境光，从相机看过去弹珠表面的窗户倒影如何变化、透过弹珠看到的桌面木纹如何弯曲，这是 Realizer 要回答的问题。这两项工作即便由同一个模型共享参数承担，把它们在概念上拆开，也有助于看清“生成画面”这件事本身能给理解带来什么。

许多判别式理解任务允许模型对外观变化保持不敏感：认出“这是一颗玻璃弹珠”，并不需要弄清房间里的窗户在哪儿。可一旦要把弹珠滚过桌面的过程画出来，窗户方位与折射几何就成了绕不开的约束。当这种生成要求进入共享表示，“玻璃”“透明”“光照”就不再只是离散的类别标签，而会对应到具体的可观测物理关系上。

不妨用一句组合泛化的 prompt 做个测试：“一件由玻璃制成的衬衫，在风中飘动。”在语言里拼接这两个概念轻而易举，可风一吹，衣角会像布一样卷起来，还是整件衬衫像硬玻璃那样晃动？如果能弯，弯到什么程度会碎？视觉概念的组合泛化实际上跨越了三个层次：

| 空间 | 组合的对象 |
| :--- | :--- |
| **Language Space** | 概念、意图和语义关系 |
| **World Representation** | 属性、物理约束、状态及其演化规律 |
| **Visual Space** | 几何、材质和光照，以及它们共同产生的像素级视觉观测 |

假设我们设定这件衬衫像布一样柔软，又能像玻璃一样折射光线：隔着袖子看过去，一道褶皱让原本笔直的窗框看起来弯了一截；当褶皱沿着袖子往上走，窗框看起来弯曲的那一截会不会也同步往上移？单看静止的一帧，褶皱和折射质感可能都很逼真；只有把视频播一遍，才能一眼看出模型有没有把力学形变与光学折射真正耦合起来。生成因此不只是理解的下游应用，也可以成为学习世界表示的一种强约束方式。

### 6.1 Tacit Knowledge：语言无法穷尽的视觉经验

人类对世界的认识，并不完全来自能够被语言显式描述的规则。摄影师知道如何布光拍出空气感，动画师知道如何调节节奏让动作显得有重量，导演知道一个眼神应该在哪半秒出现——这些经验很难被完整写成一套程序规则，更难仅凭阅读一份文本 Skill 就被另一个模型掌握。这就是迈克尔·波兰尼（Michael Polanyi）所说的**默会知识（Tacit Knowledge）**：*We can know more than we can tell.*

视觉真实感尤其依赖这类知识。一段自然的人体运动不只是骨骼和关节的轨迹，还交织着肌肉收缩、皮肤牵拉、皮下软组织震颤、衣物摩擦以及面部肌群之间微妙的协调关系。显式程序化建模可以准确表达已被人类识别和形式化的规律，但它的上限也受制于建模者的认知边界——当三维背景的几何与光追越来越逼真时，观众对人物动作和微表情的僵硬反而会更加敏感。生成模型提供了另一条路径：不必先写出微表情、皮下组织和镜头质感的完整方程，也能直接从海量真实观测中学习这些因素共同作用留下的统计痕迹。尽管它可能在训练分布外失效，但它承载了大量显式规则最难覆盖的人类视觉经验。

---

## 07 Understanding and Generation：当生成成为理解的参照与检验

如果理解模型与生成模型始终只靠单次调用连接，两者的能力演进依然相对独立；更有价值的方向，是让理解与生成在多轮交互中构成双向检验与启发的闭环。

一组控制条件在文字或脚本层面看起来往往很完整，真正生成画面之后，才容易暴露出空间条件之间的冲突或表示中的缺失，进而指引理解模型决定下一步该改什么。更有意思的是，相比纯靠 Blender 等图形软件反复调参，引入具备真实视觉先验的 Diffusion 有机会抬高整个闭环的上限。比如 Agent 看得出一件三维外套显得太僵硬，但在现有的布料和材质参数下试了很多次也调不出自然的垂坠感；给定同样的姿态和机位，Diffusion 可以借助学到的视觉先验生成一个更自然的版本，反过来供 Agent 对照着修改场景。

在《Last Train》的[另一组实验](https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#guided-rounds)里，NVIDIA Sana 团队就展示了这种跨范式参照：他们让 MiniMax H3 参考 Fable 5.2 第一版的画面逐个镜头重新生成，再让 Fable 参考这些生成画面回头修改三维场景，在保留原有构图和叙事的同时，显著改善了服装、材质和光照 [6]。

<figure class="post-film" id="cn-last-train" style="scroll-margin-top: calc(var(--nav-h) + 20px)">
  <video controls playsinline preload="none" width="1286" height="360" style="aspect-ratio: 1286 / 360" aria-label="Last Train · Fable 5.2 · Round 2 without and with MiniMax H3 feedback" poster="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/story-h3-rounds.jpg" src="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/story-h3-rounds.mp4"><a href="https://huggingface.co/datasets/Efficient-Large-Model/Sana-assets/resolve/main/Can-LLMs-Replace-Video-Diffusion/media/films/story-h3-rounds.mp4" target="_blank" rel="noopener">Last Train · Fable 5.2</a></video>
  <figcaption class="note"><a href="https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#guided-rounds" target="_blank" rel="noopener"><em>Last Train</em></a> · Fable 5.2 第二轮 · NVIDIA Sana [6]<br>左侧未参考 H3，右侧参考了 H3 生成的画面。</figcaption>
 </figure>

当然，两边虽然都是 Fable 的第二轮迭代，但轮数相同并不代表计算预算相同——要严格判断调用 H3 是否划算，还得设置对照组把同等额外算力用在更多轮 Blender 预览上再做比较。但这一闭环的机制价值已经非常清晰：理解负责提出结构化假设，生成负责把假设变成可观察的画面并提供视觉启发，评价与反馈则告诉系统它还有什么没有真正理解。

---

## 08 From Feedback to Learning：因果归因、轨迹蒸馏与外部校准

多轮交互闭环不仅能改善当下的成片，还能产生高价值的训练数据——前提是我们能从复杂的修改记录中提炼出**因果正确**的归因信号。

### 8.1 意图诊断与反事实信用分配

要把一次修改用作训练信号，首先得弄清“为什么改”以及“哪项改动真正起效”，否则极易学偏：

* **分辨人类妥协背后的真实缺陷**：假设用户要一个人物走路的全身镜头，生成的视频里脚掌已经落地，却还在地面上打滑；用户赶着交片，干脆把画面裁成了半身。如果训练只看最终采纳的成片做偏好奖励，模型很容易把这次裁剪误读为“用户偏好半身构图”，学会少拍全身，而走路脚打滑的物理硬伤却原封不动。只有把最初的要求、修改前的原片与裁剪动作放在一起对比，才能定位到脚与地面接触的失败。
* **多轮试错中的反事实消融（Credit Assignment）**：再看 Agent 自动探索的场景。一个 Agent 可能需要尝试十次才找到无遮挡的构图与相机轨迹，第十次的成片不应只是唯一被保存的结果——前九次为什么失败、改了哪些参数、修改后画面发生了什么，同样是宝贵的监督信息。不过，第十次做对了，并不能说明最后一步改的每一项参数都有功：如果相机位置和人物站位在最后一轮同时变了，系统可以分别撤回其中一项修改做反事实检验，看遮挡问题是否重现，从而剥离出真正起效的控制干预。

### 8.2 Search $\to$ Refine $\to$ Distill 与外部现实校准

当失败类型与有效干预被准确归因后，多轮试错便可纳入 **Search $\to$ Refine $\to$ Distill** 的训练飞轮：模型先提出候选，理解模型或用户检查偏差，Agent 修改条件或调用工具获得更优解，再把经过验证的高质量结果与修正轨迹蒸馏回模型权重。这并不意味着推理期搜索会消失，而是让今天需要十轮试错才能摸到的好方案，内化为下一代模型一次生成的直觉起点。在此基础上，面向 Flow Matching / Diffusion 的在线强化学习后训练（如 Flow-GRPO [7]）可以进一步使奖励与连续生成轨迹和结构约束相匹配——不把所有质量简单压成一个容易被投机取巧（Reward Hacking）的单一分数，而是分项核验身份保持、动作顺序、接触关系与局部编辑服从度。

同时，**学习闭环必须由外部现实观测持续校准**。理解模型与生成模型完全可能共享同一种认知盲区，系统内部的“互相认可”并不代表结果符合客观世界。真实拍摄的视频、可测量的几何关系、物理交互结果以及用户实际完成交付的反馈，能够注入模型内部无法自行捏造的新证据。产品由此不只是模型能力的出口，也成为模型在真实任务中暴露缺陷、获取校准并持续进化的学习入口。

---

## PART III · THE FUTURE
### Beyond Diffusion 究竟意味着什么？

Part II 讨论了理解与生成如何通过反馈形成学习闭环。再往前走一步，核心问题就不只是怎样生成更逼真的视觉观测，而是：**一个能够理解、预测和干预物理世界的系统，究竟需要什么样的内部状态与算力分配机制？**

这里需要先区分两个常被混为一谈的问题：纯视频生成模型能否独立承担完整世界模型（World Model）的职责？以及，视觉生成模型是否依然是构建世界模型的关键组成部分？前一个问题的答案未必乐观，后一个问题却很明确。

## 09 Visual Models and World State：持久记忆与反事实干预

### 9.1 为什么预测下一段画面不等于完整世界模型？

Diffusion 能不能学习世界动态？在特定封闭环境里已有肯定的探索，例如 DIAMOND 就用扩散模型模拟 Atari 游戏中的状态变化，并支撑 Agent 在其中学习行动策略 [8]。但在开放物理环境中，仅靠预测接下来的像素画面，今天的视频 Diffusion 很难独自承担通用世界模型的全部职责。

视频模型直接面对的是高维、连续、强相关的观测序列，对象身份、空间几何、运动接触、遮挡、光照与材质纹理全部纠缠在同一张像素网格上，而它们对未来因果走向的权重天差地别。比如台球桌上，球杆杆头有没有碰到白球，在画面上可能只差几个像素，却直接决定了白球接下来会不会动。单纯扩大视频模型规模或继续优化下一段视频的生成画质，并不能保证模型优先学到这些决定未来的临界状态，反而容易把大量计算花在拟合无关紧要的高频表面纹理上。更重要的是，有些关键线索只在早先的画面里闪现了几帧——等到 Agent 真正需要做决策时，眼前的画面里已经找不到它们了。

### 9.2 世界状态：记忆压缩、不确定性与 $\operatorname{do}$ 干预

对当前**世界状态（World State）**的估计，本质上是对历史观测和过往动作的一种面向决策的压缩：给定任务与预测时域，只要过去的某条信息还会改变我们对未来动作后果的判断，压缩时就必须把它持续保留下来。

比如你看着有人把钥匙放进左边的抽屉并关上：此刻画面里已经看不到钥匙了，但持久状态让你知道该拉开哪一个；如果只看见有人收起了钥匙、没看清放进哪一边，状态估计还必须诚实地保留这份**部分可观测的不确定性**。

要比较不同动作的后果，还必须区分**被动观测相关性与主动因果干预**。在人类日常演示视频里，放钥匙的人自己知道钥匙在哪儿，因此画面里“走过去拉开抽屉”几乎总能拿到钥匙；如果模型只是拟合演示数据的条件分布，当钥匙明明在左边、我们却偏偏命令机器人去拉右边抽屉时，模型就可能凭空在右抽屉里“生成”出一把钥匙。假设当前状态 $S_t$ 包含预测所需的历史信息，对于候选动作序列 $a$，真正支持规划的世界模型需要预测的是施加主动干预后的未来 $H$ 步状态分布：

$$p\bigl(S_{t+1:t+H} \mid S_t, \operatorname{do}(A_{t:t+H-1} = a)\bigr)$$

这里的 $\operatorname{do}(\cdot)$ 表示由系统主动将动作序列 $A_{t:t+H-1}$ 设定为 $a$。当当前状态还不确定时，系统应先根据历史观测和动作估计各可能状态的后验信念概率，再按信念概率对同一组动作在不同状态下的干预分布做加权平均。把“状态信念估计”与“干预动态预测”显式拆开，出问题时我们也才方便诊断：模型究竟是记错了钥匙的位置，还是记对了位置、却以为随便拉开哪个抽屉都能找到钥匙？

---

## 10 World Representation：形式不重要，能否支持推理与干预才重要

World State 需要载体，但它不该被过早限定为某一种单一的 Latent、Scene Graph 或固定维度的向量。不同任务与时间尺度下，最经济的信息载体往往不同：有时一段代码就足以描述场景几何、对象关系与相机轨迹；有时一张关键帧图像比抽象向量更能保留真实的视觉证据；有时连续 Latent 更适合承载高频动态；还有些复杂任务需要把结构化对象、关键帧、连续特征与程序状态组合起来。

这些形式各有代价：代码和 Scene Graph 可解释、可编辑，却难以经济地表达复杂自然外观；关键帧保留了观测细节，却不会自动说明遮挡背后的状态；连续 Latent 紧凑且适合神经预测，但其内部信息是否可读、可控，高度依赖编码方式与训练目标。因此，评价一种 **World Representation（世界表示）** 的核心标准不在于形式看起来是否统一，而在于它能否支撑系统需要完成的五项操作：

* **Persistent（持久性）**：实体身份和关键状态能否跨时间稳定保持，尤其是在经历完全遮挡与大幅视角切换之后？
* **Predictive（可预测性）**：它是否保留了足以预测未来状态演化的动力学信息，而不只是静态压缩当前画面？
* **Controllable（可控性）**：外部动作干预或条件改变时，表示能否对应地做局部状态更新？
* **Composable（可组合性）**：它能否组合新的对象、属性、关系与动作，同时维持真实世界中的条件依赖？
* **Renderable（可渲染性）**：它能否按需转化为可观察的视觉结果，供人类或其他感知模型检查？

值得注意的是，可控与可组合并不意味着把所有因素强行做成统计正交的完全解耦：给角色换一件衣服不应该改变人物身份，却理应改变布料形变；移动光源不应该改变建筑几何，却必须同步刷新反射和阴影。好的表示既要支持有意义的独立变量干预，也要忠实保留物理世界中的条件依赖。

如果选择连续 Latent 作为其中一种载体，底层 Tokenizer 就会直接决定哪些信息能够进入下游模型。在 DA-VAE 的消融实验中，随着细节对齐（Detail Alignment）权重的增加，像素重建 PSNR 持续下降，下游生成 FID 却持续改善 [9]——这说明评价一种表示不能只看它还原当前像素的能力，还要看它是否便于状态预测、控制与生成实现。V-JEPA 等预测式表示学习则提供了另一重佐证：模型不一定非要重建输入中的每一个像素，通过在特征空间预测视频中被掩蔽区域的表征同样能学到有效的世界动态 [10]。无论底层采用代码、关键帧、Latent 还是混合表示，真正重要的是它能否成为不同模块共同读取、更新和干预的状态协议。

---

## 11 Toward a General Video Simulator：围绕共享状态的协作与未解之问

World State 的价值，最终要看它能否支撑一个真正可用的模拟系统。**General Video Simulator（通用视频模拟器）** 不只是生成更长的视频，也不只是预测下一帧像素，而是一个能够在条件、状态与动作约束下持续推演并按需呈现世界变化的系统。它不必是一个包办一切的单体网络，更清晰的系统架构是让不同能力围绕共享状态接口协作：

| 组成部分 | 主要职责 |
| :--- | :--- |
| **LLM / VLM** | 理解用户意图、识别场景语义、组织任务、规划候选动作并评价结果 |
| **World Representation** | 承载对未来推演有用的实体、关系、几何与动态状态（代码、图像帧、Latent 或混合表示） |
| **Dynamics Model / State Transition** | 根据当前状态与候选动作干预，预测下一时刻的状态分布及其不确定性 |
| **Graphics / Simulation** | 处理规则明确、可计算、需要高精度约束的确定性几何与物理机制 |
| **Generative Model (Realizer)** | 实现难以显式编程的高维视觉分布，包括复杂外观、材质、微形变与随机高频动态 |
| **Feedback / Evaluation** | 检查状态预测与视觉生成是否满足动作与任务约束，并将偏差转化为修正信号 |

设 $X_t$ 是视觉观测，$S_t$ 是包含必要历史信息的世界状态，$A_t$ 是动作（假设拍摄机位等条件已给定），其中三项核心学习任务可以写得非常明确：
* **感知与状态估计** $p(S_t \mid X_{\le t}, A_{<t})$：根据已有的历史观测和过往动作，估计当前状态信念；
* **动态转移预测** $p(S_{t+1} \mid S_t, A_t)$：给定当前状态和候选动作，在紧凑状态空间预测下一步演化；
* **视觉实现（Realization）** $p(X_t \mid S_t)$：把给定状态按需呈现为可见画面。

这三项任务既可以由独立模块分担，也可以由同一模型共享部分参数完成。关键在于**推演与渲染在计算上的解耦**：比如要让机器人把桌面上的球推到标记处，Dynamics Model 可以先根据球的位置、速度和桌面摩擦，在轻量级状态空间里快速推演比较十几种推法会让球停在哪里；选定方案后，若需要视觉预览或校验，再调用生成模型把少数候选轨迹渲染成画面；等真实推了一杆、发现球停得比预想更近时，新的观测残差又会即时更新系统对桌面摩擦的状态信念。在这套体系中，视频生成模型的长期价值无需建立在“独自成为智能核心”之上——只要能严守 World State 约束并高效实现复杂视觉分布，它就是模拟器中不可替代的视觉实现机制。

当然，写到这里也必须保留一份开放的审慎：**上面那张表里的模块分工，究竟有多少需要硬编码进未来的模型结构里？我并不确定。** 把几何、材质、动力学和渲染拆开，极大地方便了我们分析问题；可一旦把这套人为划分固定死，模型将来能学到什么，反倒可能受限于人类今天能用语言和公式说清楚什么。桌面的摩擦系数当然可以事先写进物理模拟器；可要是没有人预先告诉模型“什么是摩擦”呢？能不能找到一种足够简洁通用的表示与预测目标，让模型从大规模连续观测和交互中，自己涌现出哪些状态值得长期保留、以及支配这些状态演化的底层规律？语言模型已经找到了 Next-Token Prediction；而在连续的视觉与物理世界里，什么样的学习目标能扮演真正对等的角色，今天我们还没有足够好的答案。

但评测标尺的迁移已经没有悬念：**Visual Plausibility is not World Consistency（视觉逼真不等于世界一致）。** 一个系统是否真正接近 General Video Simulator，不能只看生成的视频是否流畅漂亮，而必须检验实体身份能否跨遮挡保持、动作干预是否兑现相应因果、未见过的对象与动作组合能否合理泛化，以及长时程运行后世界状态是否依然稳固自洽。

---

## 12 Value of Computation：下一单位算力应该花在哪里？

即使系统拥有了理想的世界表示与通用视频模拟器，落到真实任务中仍然面对一个基础约束：计算预算通常是有限的，**下一步应该把算力花在哪里？**

回顾现有的稠密视频扩散模型（如时空 DiT），其算力分配在结构上近乎“平均主义”：在同一次采样里，背景中静止不动的砖墙、水洼里随机荡开的涟漪，与决定剧情走向的几个关键接触像素，往往消耗着同等量级的注意力与前馈计算。即便在早期的 Agent 渲染工作流中，调用流程也大多是固化的——按固定分辨率跑预览、按固定步数做去噪、按固定轮数做修正。

然而，不同阶段的误差来源与因果权重截然不同。如果画面出错是因为人物站错了位置、相机选错了仰角或动作早了半秒，直接修改显式代码参数通常更直接；如果场景骨架已经对齐，差距集中在皮肤质感、发丝飞舞或水面复杂反射上，继续堆砌程序细节的边际收益往往很低；而如果眼下两个候选动作会将事态推向截然不同的未来分支，算力就更值得优先拿去推演和比较它们的后果，而不是急着把其中一条分支渲染成高清视频。

### 12.1 并非所有不确定性都值得计算：决策熵与感知自由度

要打破固化的调用流水线，Agent 需要把“调用哪个模块、以什么精度运行”本身视为一个序贯决策问题——不在各个模块间平均分配预算，而是根据当前的任务目标、剩余误差与不确定性，在修改程序、更新世界状态、调用物理模拟、生成视觉候选、执行感知质检乃至停止搜索之间动态选择。若决定继续投入计算，一个自然的准则是按**单位成本的预期信息增益**来挑选下一步计算动作 $a^*$：

$$a^* = \arg\max_a \frac{\mathbb{E}[\text{Information Gain} \mid a]}{\text{Cost}(a)}$$

这里的候选动作 $a$ 可以是一次低清渲染预览、一次局部条件生成、一次 VLM 视觉检查、一次状态空间推演，或是一次外部物理求解。引入这一表达式并非要求 Agent 在每一步都求出精确解析解，而是确立一条分配原则：**算力应优先投向最可能改变后续决策、消减关键不确定性的环节。**

这里有一个容易混淆的关键细节：分子中的“信息增益”针对的不是原始画面的像素熵，而是**与任务和决策直接相关的目标变量**。记当前历史证据为 $\mathcal{H}_t$，记决定镜头成败或未来因果走向的关键隐变量为 $Z$（例如“接触点是否穿帮”“动作干预后物体落入哪个状态分支”），记执行计算动作 $a$ 后新获得的观测为 $O_a$，则有效信息增益对应于条件互信息：

$$\mathbb{E}[\text{Information Gain} \mid a] = I(Z; O_a \mid \mathcal{H}_t) = H(Z \mid \mathcal{H}_t) - \mathbb{E}_{O_a}\bigl[H(Z \mid \mathcal{H}_t, O_a)\bigr]$$

区分关键变量 $Z$ 与全图原始像素 $X$，恰好把前文关于可控生成与世界状态的讨论连接了起来：水花碎裂的具体形态、风吹衣角的细微纹理拥有很高的像素条件熵 $H(X \mid C)$，但只要它们落在创作者允许的感知自由度（Perceptual Freedom）之内、不影响叙事事实与状态转移，它们关于 $Z$ 的决策互信息就接近于零——在这类细节上反复搜索或做高精度物理求解并不划算，交给生成模型的统计先验单次补全即可。反过来，台球桌上杆头与白球之间那几个像素的间隙，虽然占画面的面积微乎其微，却直接锁死了 $Z$ 的因果分支，单位像素承载的决策价值极高。

### 12.2 多保真度探测与“廉价预览”的三道边界

在工程实现上，视觉计算天然具备丰富的**多保真度（Multi-fidelity）层级**：从毫秒级的抽象状态推演（$S_t \to S_{t+1}$）与几何包围盒碰撞检测，到几十毫秒的光栅化深度/线框代理预览，再到秒级的少步低分辨率神经渲染，直至分钟级的全分辨率路径追踪或多步视频生成。Song 等人 [11] 在多保真度贝叶斯优化中给出过一套清晰的调度框架：利用高斯过程估计一次低精度试验能在多大程度上减少对高精度目标函数的不确定性，再将预期信息增益除以试验成本；一旦低精度探测的性价比低于直接运行高精度试验，就果断停止低保真探索。

以拍摄“球杆击中白球瞬间”的机位选择为例：可以将同一机位的低分辨率预览和最终成片配对，分别标注接触点是否清晰可见，从而估计看过预览后对成片中接触点可见性的判断还剩多少不确定性。假设完整渲染需要 $C_{\text{full}} = 10\text{s}$，低清预览只要 $C_{\text{prev}} = 1\text{s}$ 且能消除一半的不确定性，以完整渲染为基准，预览每秒提供的信息量似乎是它的 5 倍。但在真实系统里，“先跑廉价预览再做高精度渲染”并非总能省钱。做一个简化的说明性推演：假设候选方案一次合格的先验概率为 $p$，预览与完整渲染之间的中间计算无法复用，且预览能以检出率 $r \in [0, 1]$ 提前拦下不合格方案（假设无误杀），那么引入预览能降低期望总耗时的前提是：

$$C_{\text{prev}} < (1 - p) \cdot r \cdot C_{\text{full}}$$

这个简单的不等式直观揭示了多保真度调度的三道现实边界：

* **沉没成本与不可复用边界（当 $p \to 1$ 时）**：如果上游条件已经高度可靠，或者无论预览结果如何最终都必须跑一遍完整渲染且两次计算不可复用，预览就退化成了纯额外开销；如上述参数下必跑完整渲染时，先看预览反而要多等 1 秒。
* **可观测性地板与局部高保真探测（当 $r \to 0$ 时）**：如果杆头和白球之间只差几个像素，全图低分辨率预览根本分辨不出来有没有撞上（检出率 $r \approx 0$），低清预览的信息增益就会归零。此时算力既不该拿去盲目重跑 10 秒的全片渲染，也不该继续看全图低清预览，而应打破“全图同分辨率”的惯性——**仅对接触发生那一帧、杆头与白球交界处的局部兴趣区域（ROI）做高分辨率渲染或精确几何求交**，在压低探测成本 $C$ 的同时把检出率 $r$ 拉回高位。
* **跨保真度代理偏差（Proxy Misalignment）**：廉价代理有时不仅会漏检，还会引入系统性偏差。比如用简陋的光栅化预览去评估“玻璃衬衫的折射”或“丝绸垂坠感”，由于低保真管线本身缺乏高阶光学与柔体形变先验，预览看起来僵硬并不代表交给神经 Realizer 后成片也会失败；校准不同保真度代理的能力盲区，本身就是评估信息增益的一部分。

### 12.3 按误差源路由算力，以及“何时停止计算”

把上述逻辑放入完整系统，Agent 的算力分配就不应被固定的模型调用顺序绑架，而应顺着任务中的不确定性与误差类型动态路由。下表梳理了典型创作与模拟场景下的算力调度启发式规则（具体分界随任务容错度与工具延迟而异）：

| 当前瓶颈与不确定性来源 | 优先调度的计算动作 $a^*$ | 为什么其他计算方式不划算 |
| :--- | :--- | :--- |
| **空间构图、遮挡或动作时序偏差**（如主体偏离、碰撞早了几帧） | 修改显式代码参数，配合毫秒级几何代理或单帧线框预览 | 调用高维视频扩散反复重抽，既慢又难以保证单帧级精确对齐 |
| **长程因果与多分支动作后果不明**（如不同推球力度或路径选择） | 在紧凑 World State 中并行推演 $p(S_{t+1} \mid S_t, A_t)$ | 尚未选定动作分支就逐一解码成高清视频，大量算力浪费在废弃分支的像素渲染上 |
| **局部关键临界点存疑**（如杆头与白球是否接触、手部交接瞬间） | 针对关键帧与局部区域（ROI）做高保真渲染或精确物理求交 | 全图低清预览看不清亚像素误差（$r \approx 0$），全序列高清渲染成本过高 |
| **结构已锁定，缺自然质感与高频动态**（如水冠飞溅、衣料微褶、环境光影） | 锁定结构化条件，少步调用条件生成模型（Realizer） | 用显式程序和物理网格逐项硬算，资产准备与求解代价急剧膨胀 |
| **多轮同层微调后画面原地打转**（如人脸神态连续几十次改动仍差一口气） | **执行停止动作 $a_{\text{stop}}$**：终止当前参数搜索，切换表示接口或请求外部反馈 | 当前控制接口缺乏对应变量时，继续堆叠同层推理算力的预期信息增益趋近于零 |

<figure class="voc-figure" style="margin: 2rem 0; text-align: center;">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 980 680"
    width="100%"
    style="max-width: 960px; height: auto; display: block; margin: 0 auto;"
    role="img"
    aria-labelledby="voc-title voc-desc"
  >
    <title id="voc-title">Value of Computation：多保真度算力路由与停止边界</title>
    <desc id="voc-desc">展示 Agent 如何根据当前状态与误差来源，按单位成本的决策信息增益在代码几何代理、紧凑状态推演、局部 ROI 探测、少步神经生成与停止动作之间动态分配算力，并给出多保真度预览门控的三个边界条件。</desc>

    <style>
      .voc-root {
        --voc-bg: #ffffff;
        --voc-surface: #f8fafc;
        --voc-card: #ffffff;
        --voc-border: #cbd5e1;
        --voc-border-subtle: #e2e8f0;
        --voc-text: #0f172a;
        --voc-muted: #475569;
        --voc-faint: #64748b;

        --voc-blue: #2563eb;
        --voc-blue-bg: #eff6ff;
        --voc-blue-border: #93c5fd;

        --voc-teal: #0d9488;
        --voc-teal-bg: #f0fdfa;
        --voc-teal-border: #5eead4;

        --voc-amber: #d97706;
        --voc-amber-bg: #fffbeb;
        --voc-amber-border: #fcd34d;

        --voc-indigo: #4f46e5;
        --voc-indigo-bg: #eef2ff;
        --voc-indigo-border: #a5b4fc;

        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif;
      }

      @media (prefers-color-scheme: dark) {
        .voc-root {
          --voc-bg: #0b1120;
          --voc-surface: #111827;
          --voc-card: #1e293b;
          --voc-border: #334155;
          --voc-border-subtle: #1e293b;
          --voc-text: #f1f5f9;
          --voc-muted: #cbd5e1;
          --voc-faint: #94a3b8;

          --voc-blue: #60a5fa;
          --voc-blue-bg: #172554;
          --voc-blue-border: #1d4ed8;

          --voc-teal: #2dd4bf;
          --voc-teal-bg: #042f2e;
          --voc-teal-border: #0f766e;

          --voc-amber: #fbbf24;
          --voc-amber-bg: #451a03;
          --voc-amber-border: #b45309;

          --voc-indigo: #818cf8;
          --voc-indigo-bg: #1e1b4b;
          --voc-indigo-border: #4338ca;
        }
      }

      :is(html.dark, [data-theme="dark"], body.dark) .voc-root {
        --voc-bg: #0b1120;
        --voc-surface: #111827;
        --voc-card: #1e293b;
        --voc-border: #334155;
        --voc-border-subtle: #1e293b;
        --voc-text: #f1f5f9;
        --voc-muted: #cbd5e1;
        --voc-faint: #94a3b8;

        --voc-blue: #60a5fa;
        --voc-blue-bg: #172554;
        --voc-blue-border: #1d4ed8;

        --voc-teal: #2dd4bf;
        --voc-teal-bg: #042f2e;
        --voc-teal-border: #0f766e;

        --voc-amber: #fbbf24;
        --voc-amber-bg: #451a03;
        --voc-amber-border: #b45309;

        --voc-indigo: #818cf8;
        --voc-indigo-bg: #1e1b4b;
        --voc-indigo-border: #4338ca;
      }

      :is(html.light, [data-theme="light"], body.light) .voc-root {
        --voc-bg: #ffffff;
        --voc-surface: #f8fafc;
        --voc-card: #ffffff;
        --voc-border: #cbd5e1;
        --voc-border-subtle: #e2e8f0;
        --voc-text: #0f172a;
        --voc-muted: #475569;
        --voc-faint: #64748b;

        --voc-blue: #2563eb;
        --voc-blue-bg: #eff6ff;
        --voc-blue-border: #93c5fd;

        --voc-teal: #0d9488;
        --voc-teal-bg: #f0fdfa;
        --voc-teal-border: #5eead4;

        --voc-amber: #d97706;
        --voc-amber-bg: #fffbeb;
        --voc-amber-border: #fcd34d;

        --voc-indigo: #4f46e5;
        --voc-indigo-bg: #eef2ff;
        --voc-indigo-border: #a5b4fc;
      }

      .voc-math {
        font-family: 'STIX Two Math', 'Cambria Math', 'Times New Roman', Georgia, serif;
      }
      .voc-mono {
        font-family: 'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, monospace;
      }
    </style>

    <defs>
      <marker id="voc-arr-neutral" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#64748b" />
      </marker>
      <marker id="voc-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#2563eb" />
      </marker>
      <marker id="voc-arr-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#0d9488" />
      </marker>
      <marker id="voc-arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#d97706" />
      </marker>
      <marker id="voc-arr-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#4f46e5" />
      </marker>
    </defs>

    <g class="voc-root">
      <rect x="4" y="4" width="972" height="672" rx="14" fill="var(--voc-bg)" stroke="var(--voc-border)" stroke-width="1.2" />

      <text x="28" y="34" font-size="15.5" font-weight="700" fill="var(--voc-text)">
        Value of Computation：多保真度算力路由与停止边界
      </text>
      <text x="28" y="53" font-size="11.5" fill="var(--voc-faint)">
        Dynamic Compute Routing by Error Source, Multi-Fidelity Probing Gate &amp; Optimal Stopping
      </text>

      <g transform="translate(626, 26)">
        <circle cx="8" cy="6" r="4.5" fill="var(--voc-blue)" />
        <text x="18" y="10" font-size="11" fill="var(--voc-muted)">结构 / 状态推演</text>

        <circle cx="116" cy="6" r="4.5" fill="var(--voc-teal)" />
        <text x="126" y="10" font-size="11" fill="var(--voc-muted)">局部探测 / 神经渲染</text>

        <circle cx="244" cy="6" r="4.5" fill="var(--voc-amber)" />
        <text x="254" y="10" font-size="11" fill="var(--voc-muted)">停止 / 门控边界</text>
      </g>

      <line x1="28" y1="64" x2="954" y2="64" stroke="var(--voc-border-subtle)" stroke-width="1" />

      <path
        d="M 899,206 L 899,92 Q 899,84 891,84 L 154,84 Q 146,84 146,92 L 146,101"
        fill="none"
        stroke="#4f46e5"
        stroke-width="1.4"
        stroke-dasharray="5,4"
        marker-end="url(#voc-arr-indigo)"
      />
      <rect x="372" y="73" width="296" height="22" rx="11" fill="var(--voc-indigo-bg)" stroke="var(--voc-indigo-border)" stroke-width="1" />
      <text x="520" y="88" text-anchor="middle" font-size="11" font-weight="600" fill="var(--voc-indigo)">
        在线推理闭环：回流新观测 <tspan class="voc-math" font-style="italic">O</tspan><tspan class="voc-math" font-style="italic" dy="2.5" font-size="8.5">a</tspan><tspan dy="-2.5">，更新信念 (</tspan><tspan class="voc-math" font-style="italic">S</tspan><tspan class="voc-math" dy="2.5" font-size="8.5">t</tspan><tspan dy="-2.5">, </tspan><tspan class="voc-math" font-style="italic">H</tspan><tspan class="voc-math" dy="2.5" font-size="8.5">t+1</tspan><tspan dy="-2.5">)</tspan>
      </text>

      <rect x="28" y="104" width="236" height="152" rx="10" fill="var(--voc-surface)" stroke="var(--voc-border)" stroke-width="1.2" />
      <text x="44" y="125" class="voc-mono" font-size="10" font-weight="700" letter-spacing="0.5" fill="var(--voc-faint)">
        INPUT · 状态与误差源诊断
      </text>
      <text x="44" y="148" font-size="12.5" font-weight="700" fill="var(--voc-text)">
        当前证据与残差 (<tspan class="voc-math" font-style="italic">S</tspan><tspan class="voc-math" dy="3" font-size="9">t</tspan><tspan dy="-3">, </tspan><tspan class="voc-math" font-style="italic">H</tspan><tspan class="voc-math" dy="3" font-size="9">t</tspan><tspan dy="-3">)</tspan>
      </text>
      <text x="44" y="173" font-size="11.5" fill="var(--voc-muted)">
        • 区分任务关键隐变量 <tspan class="voc-math" font-style="italic" font-weight="600" fill="var(--voc-text)">Z</tspan> 与可自由
      </text>
      <text x="53" y="191" font-size="11.5" fill="var(--voc-muted)">
        发挥的感知细节熵 <tspan class="voc-math" font-style="italic">H</tspan>(<tspan class="voc-math" font-style="italic">X</tspan> | <tspan class="voc-math" font-style="italic">C</tspan>)
      </text>
      <text x="44" y="216" font-size="11.5" fill="var(--voc-muted)">
        • 定位瓶颈：几何时序 / 动作因果
      </text>
      <text x="53" y="234" font-size="11.5" fill="var(--voc-muted)">
        / 局部接触 / 质感 / 控制接口饱和
      </text>

      <line x1="146" y1="256" x2="146" y2="279" stroke="#64748b" stroke-width="1.5" marker-end="url(#voc-arr-neutral)" />

      <rect x="28" y="282" width="236" height="238" rx="10" fill="var(--voc-indigo-bg)" stroke="var(--voc-indigo-border)" stroke-width="1.5" />
      <text x="44" y="303" class="voc-mono" font-size="10" font-weight="700" letter-spacing="0.5" fill="var(--voc-indigo)">
        ROUTER · 算力分配准则
      </text>
      <text x="44" y="325" font-size="12.5" font-weight="700" fill="var(--voc-text)">
        最大化单位成本决策信息增益
      </text>

      <rect x="40" y="338" width="212" height="66" rx="7" fill="var(--voc-card)" stroke="var(--voc-indigo-border)" stroke-width="1" />
      <text x="49" y="376" class="voc-math" font-size="13" fill="var(--voc-text)">
        <tspan font-style="italic" font-weight="700">a</tspan><tspan dy="-5" font-size="9.5">*</tspan><tspan dy="5"> = argmax</tspan><tspan dy="6" font-size="9.5" font-style="italic">a</tspan>
      </text>
      <line x1="129" y1="371" x2="243" y2="371" stroke="var(--voc-text)" stroke-width="1.1" />
      <text x="186" y="360" text-anchor="middle" class="voc-math" font-size="12.5" fill="var(--voc-text)">
        <tspan font-style="italic">I</tspan>(<tspan font-style="italic">Z</tspan>; <tspan font-style="italic">O</tspan><tspan dy="3" font-size="8.5" font-style="italic">a</tspan><tspan dy="-3"> | </tspan><tspan font-style="italic">H</tspan><tspan dy="3" font-size="8.5" font-style="italic">t</tspan><tspan dy="-3">)</tspan>
      </text>
      <text x="186" y="388" text-anchor="middle" class="voc-math" font-size="12" fill="var(--voc-text)">
        Cost(<tspan font-style="italic">a</tspan>)
      </text>

      <text x="44" y="428" font-size="11.5" fill="var(--voc-muted)">
        • 仅对<tspan font-weight="600" fill="var(--voc-text)">改变后续决策</tspan>的证据付费
      </text>
      <text x="44" y="450" font-size="11.5" fill="var(--voc-muted)">
        • 水花具体形态等 <tspan class="voc-math" font-style="italic">I</tspan>(<tspan class="voc-math" font-style="italic">Z</tspan>; <tspan class="voc-math" font-style="italic">O</tspan><tspan dy="2.5" font-size="8.5">a</tspan><tspan dy="-2.5">) ≈ 0</tspan>
      </text>
      <text x="53" y="468" font-size="11.5" fill="var(--voc-muted)">
        直接交由先验单次补全
      </text>
      <text x="44" y="494" font-size="11.5" font-weight="600" fill="var(--voc-indigo)">
        → 按瓶颈路由至右侧 5 类动作
      </text>

      <line x1="264" y1="312" x2="313" y2="312" stroke="#0d9488" stroke-width="1.6" marker-end="url(#voc-arr-teal)" />
      <path d="M 288,312 L 288,148 Q 288,140 296,140 L 313,140" fill="none" stroke="#2563eb" stroke-width="1.5" marker-end="url(#voc-arr-blue)" />
      <path d="M 288,234 Q 288,226 296,226 L 313,226" fill="none" stroke="#2563eb" stroke-width="1.5" marker-end="url(#voc-arr-blue)" />
      <path d="M 288,312 L 288,390 Q 288,398 296,398 L 313,398" fill="none" stroke="#0d9488" stroke-width="1.5" marker-end="url(#voc-arr-teal)" />
      <path d="M 288,390 L 288,476 Q 288,484 296,484 L 313,484" fill="none" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,3" marker-end="url(#voc-arr-amber)" />
      <circle cx="288" cy="312" r="3.5" fill="var(--voc-indigo)" />

      <g transform="translate(316, 104)">
        <rect x="0" y="0" width="492" height="72" rx="9" fill="var(--voc-card)" stroke="var(--voc-blue-border)" stroke-width="1.3" />
        <rect x="0" y="0" width="5" height="72" rx="2.5" fill="var(--voc-blue)" />
        <rect x="14" y="13" width="64" height="20" rx="5" fill="var(--voc-blue-bg)" />
        <text x="46" y="27" text-anchor="middle" class="voc-mono" font-size="10" font-weight="700" fill="var(--voc-blue)">L1 · ~ms</text>
        <text x="86" y="27" font-size="12.5" font-weight="700" fill="var(--voc-text)">构图 / 机位 / 时序偏差</text>
        <text x="14" y="52" font-size="11.5" fill="var(--voc-muted)">主体偏离、遮挡或碰撞早了几帧</text>

        <line x1="242" y1="12" x2="242" y2="60" stroke="var(--voc-border-subtle)" stroke-width="1" />

        <text x="254" y="27" font-size="12.5" font-weight="700" fill="var(--voc-blue)">修改显式代码 + 几何代理预览</text>
        <text x="254" y="52" font-size="11.5" fill="var(--voc-muted)">线框 / 包围盒即时校验，免于重抽像素</text>
      </g>

      <g transform="translate(316, 190)">
        <rect x="0" y="0" width="492" height="72" rx="9" fill="var(--voc-card)" stroke="var(--voc-blue-border)" stroke-width="1.3" />
        <rect x="0" y="0" width="5" height="72" rx="2.5" fill="var(--voc-blue)" />
        <rect x="14" y="13" width="72" height="20" rx="5" fill="var(--voc-blue-bg)" />
        <text x="50" y="27" text-anchor="middle" class="voc-mono" font-size="10" font-weight="700" fill="var(--voc-blue)">L2 · ~10ms</text>
        <text x="94" y="27" font-size="12.5" font-weight="700" fill="var(--voc-text)">多分支长程因果不明</text>
        <text x="14" y="52" font-size="11.5" fill="var(--voc-muted)">候选动作将导向截然不同的未来状态</text>

        <line x1="242" y1="12" x2="242" y2="60" stroke="var(--voc-border-subtle)" stroke-width="1" />

        <text x="254" y="27" font-size="12.5" font-weight="700" fill="var(--voc-blue)">
          紧凑状态推演 <tspan class="voc-math" font-style="italic">p</tspan>(<tspan class="voc-math" font-style="italic">S</tspan><tspan class="voc-math" dy="3" font-size="9">t+1</tspan><tspan dy="-3"> | </tspan><tspan class="voc-math" font-style="italic">S</tspan><tspan class="voc-math" dy="3" font-size="9">t</tspan><tspan dy="-3">, </tspan><tspan class="voc-math" font-style="italic">A</tspan><tspan class="voc-math" dy="3" font-size="9">t</tspan><tspan dy="-3">)</tspan>
        </text>
        <text x="254" y="52" font-size="11.5" fill="var(--voc-muted)">状态空间并行择优，不渲染废弃分支像素</text>
      </g>

      <g transform="translate(316, 276)">
        <rect x="0" y="0" width="492" height="72" rx="9" fill="var(--voc-card)" stroke="var(--voc-teal-border)" stroke-width="1.3" />
        <rect x="0" y="0" width="5" height="72" rx="2.5" fill="var(--voc-teal)" />
        <rect x="14" y="13" width="64" height="20" rx="5" fill="var(--voc-teal-bg)" />
        <text x="46" y="27" text-anchor="middle" class="voc-mono" font-size="10" font-weight="700" fill="var(--voc-teal)">L3 · ~1s</text>
        <text x="86" y="27" font-size="12.5" font-weight="700" fill="var(--voc-text)">局部关键临界点存疑</text>
        <text x="14" y="52" font-size="11.5" fill="var(--voc-muted)">
          如杆头击白球瞬间，全图低清 <tspan class="voc-math" font-style="italic">r</tspan> ≈ 0
        </text>

        <line x1="242" y1="12" x2="242" y2="60" stroke="var(--voc-border-subtle)" stroke-width="1" />

        <text x="254" y="27" font-size="12.5" font-weight="700" fill="var(--voc-teal)">关键帧 + 局部 ROI 高保真探测</text>
        <text x="254" y="52" font-size="11.5" fill="var(--voc-muted)">仅对接触点做局部高清渲染或精确求交</text>
      </g>

      <g transform="translate(316, 362)">
        <rect x="0" y="0" width="492" height="72" rx="9" fill="var(--voc-card)" stroke="var(--voc-teal-border)" stroke-width="1.3" />
        <rect x="0" y="0" width="5" height="72" rx="2.5" fill="var(--voc-teal)" />
        <rect x="14" y="13" width="64" height="20" rx="5" fill="var(--voc-teal-bg)" />
        <text x="46" y="27" text-anchor="middle" class="voc-mono" font-size="10" font-weight="700" fill="var(--voc-teal)">L4 · ~5s</text>
        <text x="86" y="27" font-size="12.5" font-weight="700" fill="var(--voc-text)">缺高频质感与默会动态</text>
        <text x="14" y="52" font-size="11.5" fill="var(--voc-muted)">骨架已锁定，差水冠 / 衣褶 / 复杂反射</text>

        <line x1="242" y1="12" x2="242" y2="60" stroke="var(--voc-border-subtle)" stroke-width="1" />

        <text x="254" y="27" font-size="12.5" font-weight="700" fill="var(--voc-teal)">
          少步条件生成 <tspan class="voc-math" font-style="italic">p</tspan>(<tspan class="voc-math" font-style="italic">X</tspan><tspan class="voc-math" dy="3" font-size="9">t</tspan><tspan dy="-3"> | </tspan><tspan class="voc-math" font-style="italic">S</tspan><tspan class="voc-math" dy="3" font-size="9">t</tspan><tspan dy="-3">, </tspan><tspan class="voc-math" font-style="italic">C</tspan>)
        </text>
        <text x="254" y="52" font-size="11.5" fill="var(--voc-muted)">调用 Realizer 视觉先验单次补全自由度</text>
      </g>

      <g transform="translate(316, 448)">
        <rect x="0" y="0" width="492" height="72" rx="9" fill="var(--voc-amber-bg)" stroke="var(--voc-amber-border)" stroke-width="1.4" stroke-dasharray="5,3" />
        <rect x="14" y="13" width="54" height="20" rx="5" fill="var(--voc-card)" stroke="var(--voc-amber-border)" stroke-width="1" />
        <text x="41" y="27" text-anchor="middle" class="voc-mono" font-size="10" font-weight="700" fill="var(--voc-amber)">STOP</text>
        <text x="76" y="27" font-size="12.5" font-weight="700" fill="var(--voc-text)">多轮同层微调增益趋零</text>
        <text x="14" y="52" font-size="11.5" fill="var(--voc-muted)">如微表情数十次迭代仍缺可操作变量</text>

        <line x1="242" y1="12" x2="242" y2="60" stroke="var(--voc-amber-border)" stroke-width="1" />

        <text x="254" y="27" font-size="12.5" font-weight="700" fill="var(--voc-amber)">
          执行停止动作 <tspan class="voc-math" font-style="italic">a</tspan><tspan class="voc-math" dy="3" font-size="9">stop</tspan><tspan dy="-3">（及时止损）</tspan>
        </text>
        <text x="254" y="52" font-size="11.5" fill="var(--voc-muted)">终止空转：直接交付 / 升级表示 / 外部校准</text>
      </g>

      <path d="M 808,140 L 818,140 Q 826,140 826,148 L 826,269" fill="none" stroke="#64748b" stroke-width="1.3" />
      <path d="M 808,226 L 818,226 Q 826,226 826,234 L 826,269" fill="none" stroke="#64748b" stroke-width="1.3" />
      <path d="M 808,312 L 818,312 Q 826,312 826,304 L 826,269" fill="none" stroke="#64748b" stroke-width="1.3" />
      <path d="M 808,398 L 818,398 Q 826,398 826,390 L 826,269" fill="none" stroke="#64748b" stroke-width="1.3" />
      <line x1="826" y1="269" x2="841" y2="269" stroke="#64748b" stroke-width="1.5" marker-end="url(#voc-arr-neutral)" />
      <circle cx="826" cy="269" r="3" fill="#64748b" />

      <rect x="844" y="206" width="110" height="126" rx="9" fill="var(--voc-surface)" stroke="var(--voc-indigo-border)" stroke-width="1.3" />
      <text x="899" y="232" text-anchor="middle" font-size="12" font-weight="700" fill="var(--voc-text)">
        获得新证据 <tspan class="voc-math" font-style="italic">O</tspan><tspan class="voc-math" font-style="italic" dy="2.5" font-size="8.5">a</tspan>
      </text>
      <text x="899" y="255" text-anchor="middle" font-size="11" fill="var(--voc-muted)">评估约束残差</text>
      <text x="899" y="274" text-anchor="middle" font-size="11" fill="var(--voc-muted)">削减决策熵</text>
      <text x="899" y="298" text-anchor="middle" class="voc-math" font-size="11" fill="var(--voc-indigo)">
        <tspan font-style="italic">H</tspan>(<tspan font-style="italic">Z</tspan> | <tspan font-style="italic">H</tspan><tspan dy="2.5" font-size="8">t</tspan><tspan dy="-2.5">, </tspan><tspan font-style="italic">O</tspan><tspan dy="2.5" font-size="8" font-style="italic">a</tspan><tspan dy="-2.5">) ↓</tspan>
      </text>
      <text x="899" y="319" text-anchor="middle" font-size="10" fill="var(--voc-faint)">未收敛 ↑ 继续路由</text>

      <line x1="899" y1="332" x2="899" y2="444" stroke="#0d9488" stroke-width="1.4" marker-end="url(#voc-arr-teal)" />
      <rect x="859" y="376" width="80" height="20" rx="10" fill="var(--voc-teal-bg)" stroke="var(--voc-teal-border)" stroke-width="1" />
      <text x="899" y="390" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--voc-teal)">达标收敛</text>

      <line x1="808" y1="484" x2="841" y2="484" stroke="#d97706" stroke-width="1.5" marker-end="url(#voc-arr-amber)" />

      <rect x="844" y="448" width="110" height="72" rx="9" fill="var(--voc-surface)" stroke="var(--voc-border)" stroke-width="1.3" />
      <text x="899" y="471" text-anchor="middle" font-size="12" font-weight="700" fill="var(--voc-text)">成片交付 &amp;</text>
      <text x="899" y="490" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--voc-teal)">轨迹蒸馏摊销</text>
      <text x="899" y="508" text-anchor="middle" class="voc-mono" font-size="9.5" fill="var(--voc-faint)">Search→Distill</text>

      <rect x="28" y="540" width="926" height="118" rx="10" fill="var(--voc-surface)" stroke="var(--voc-border)" stroke-width="1.2" />

      <text x="44" y="564" font-size="12" font-weight="700" fill="var(--voc-text)">
        多保真度预览门控（何时先跑廉价预览？）
      </text>
      <rect x="44" y="575" width="258" height="40" rx="7" fill="var(--voc-card)" stroke="var(--voc-border)" stroke-width="1" />
      <text x="173" y="600" text-anchor="middle" class="voc-math" font-size="14" font-weight="700" fill="var(--voc-text)">
        <tspan font-style="italic">C</tspan><tspan dy="3" font-size="9.5" font-weight="400">prev</tspan><tspan dy="-3"> &lt; (1 − </tspan><tspan font-style="italic">p</tspan>) · <tspan font-style="italic">r</tspan> · <tspan font-style="italic">C</tspan><tspan dy="3" font-size="9.5" font-weight="400">full</tspan>
      </text>
      <text x="44" y="638" font-size="11" fill="var(--voc-faint)">
        <tspan class="voc-math" font-style="italic" fill="var(--voc-muted)">p</tspan>：候选一次合格先验  ｜  <tspan class="voc-math" font-style="italic" fill="var(--voc-muted)">r</tspan>：预览废片检出率
      </text>

      <rect x="318" y="553" width="198" height="92" rx="8" fill="var(--voc-card)" stroke="var(--voc-border-subtle)" stroke-width="1.1" />
      <text x="332" y="575" font-size="11.5" font-weight="700" fill="var(--voc-amber)">
        ① 沉没成本边界 (<tspan class="voc-math" font-style="italic">p</tspan> → 1)
      </text>
      <text x="332" y="597" font-size="11" fill="var(--voc-muted)">先验把握极高，或必跑完整渲染</text>
      <text x="332" y="615" font-size="11" fill="var(--voc-muted)">且中间计算不可复用 → 预览纯</text>
      <text x="332" y="633" font-size="11" font-weight="600" fill="var(--voc-text)">属额外开销，直接跑高精度</text>

      <rect x="530" y="553" width="198" height="92" rx="8" fill="var(--voc-card)" stroke="var(--voc-border-subtle)" stroke-width="1.1" />
      <text x="544" y="575" font-size="11.5" font-weight="700" fill="var(--voc-teal)">
        ② 可观测性地板 (<tspan class="voc-math" font-style="italic">r</tspan> → 0)
      </text>
      <text x="544" y="597" font-size="11" fill="var(--voc-muted)">亚像素级临界接触在全图低清下</text>
      <text x="544" y="615" font-size="11" fill="var(--voc-muted)">糊成一团（检出率归零）→ 切</text>
      <text x="544" y="633" font-size="11" font-weight="600" fill="var(--voc-text)">L3 关键帧局部 ROI 高清探测</text>

      <rect x="742" y="553" width="198" height="92" rx="8" fill="var(--voc-card)" stroke="var(--voc-border-subtle)" stroke-width="1.1" />
      <text x="756" y="575" font-size="11.5" font-weight="700" fill="var(--voc-blue)">
        ③ 跨保真代理偏差
      </text>
      <text x="756" y="597" font-size="11" fill="var(--voc-muted)">简陋光栅化缺高阶折射与柔体</text>
      <text x="756" y="615" font-size="11" fill="var(--voc-muted)">形变先验，预览僵硬不代表成片</text>
      <text x="756" y="633" font-size="11" font-weight="600" fill="var(--voc-text)">必败 → 校准偏差防误杀</text>
    </g>
  </svg>
  <figcaption style="margin-top: 0.75rem; font-size: 0.875rem; color: #64748b; line-height: 1.5;">
    图：面向视觉计算的动态算力路由与多保真度探测门控。系统仅对影响关键隐变量 <i>Z</i> 的不确定性付费，按误差源在 L1–L4 与停止动作 <i>a</i><sub>stop</sub> 之间分配预算，并将高频搜索轨迹蒸馏回下一代模型。
  </figcaption>
</figure>

表格与架构图中最后一路指向了一个常被忽视的元动作：**停止计算（$a_{\text{stop}}$）**。在许多视觉任务里，当系统连续尝试数十次仍无法消减某项感知差距（就像前文《Tears of Steel》人脸重建在三轮 71 次渲染后依然难以精准还原微妙神态），通常不是因为搜索步数还不够多，而是因为当前显式接口根本没有暴露能有效控制该特征的变量。此时理性的算力调度应当及时止损，要么承认该维度属于可接受的感知自由度并直接交付，要么升级控制接口与底层表示，而不是在信息增益趋近于零的区间里继续空转算力。

### 12.4 从单次推理调度到跨周期的能力摊销

再往后退一步看，计算的价值不仅管辖着**单次任务内（Inference-time）**的工具调度，也连接着**跨任务周期（Training-time）**的学习飞轮。

在推理期，Agent 依靠信息增益准则，把宝贵的在线搜索算力集中投向模型拿不准的硬骨头（如复杂遮挡、多物体临界接触）；而在系统演进的生命周期里，那些在推理期反复触发高昂搜索与回滚的瓶颈环节，恰恰标出了底座表示或 Realizer 最薄弱的坐标。通过 Part II 讨论的 `Search → Refine → Distill` 闭环，系统可以将高频出现的昂贵搜索轨迹蒸馏回模型权重——把今天需要多轮慢思考与外部模拟才能算对的结果，摊销为明天模型少步生成的直觉起点，从而将省下来的在线算力预算继续推向更复杂的未知场景。

这也把前面几章重新连接了起来：World Representation 决定了系统能够存取和保留什么信息；不同模块提供了不同代价与精度的计算方式；而 Value of Computation 决定了此刻应该调用哪一种能力、投入多少预算，又该在何时停手。静止背景可能只需要低成本的状态维持，关键接触需要更精确的状态推断，复杂外观则可以放心交给生成先验补全。

**智能不仅体现在能否做出更准的预测，也体现在能否判断下一次什么值得计算。**

---

## Conclusion · Beyond Generation, Toward World Simulation

**Maybe Astra is all you need. But what does Astra need?**

短期内，视频模型或许不再需要争夺智能系统的中心位置。随着 LLM Agent 在空间理解与规划上的进步，生成过程可以得到更准确的结构化控制，视频模型也就更容易进入真实的创作工作流。一个能够稳定执行计划、支持局部反复修改且交互低延迟的生成器，本身就具有很高的生产价值。

中期来看，理解与生成需要跨过静态接口走向共同学习：理解提供更精准的条件与评价，生成暴露表示中的缺口并承载语言难以穷尽的默会视觉经验，真实观测与产品反馈则负责校准两者，让多轮试错持续沉淀为模型的直觉。

长期而言，产品化只是视觉智能发展的一段旅程，而不是终点。一个模型能够生成逼真的视频，不代表它理解了视频背后的世界；能够拟合下一帧画面，也不代表它掌握了动作干预与未来状态之间的因果关系。Diffusion 的长远价值不在于一直占据生成系统的中心，而在于它提供了一种从数据中学习复杂视觉分布、并将抽象状态转化为感知结果的机制。World Model 不必亲自生成每一处视觉细节，Realizer 也不必独自理解全部世界规律——真正重要的，是两者能否通过足够丰富的状态表示与可靠的控制接口协同工作。

最终目标不是生成更多像素，而是用更集约的计算学到更多关于世界的知识，并把这些知识按需、可靠地实现出来。

要看生成结果能否经得起下一次修改，不妨回到《Vesper House》里那扇挂着雨滴的窗前。假设导演看完第一版，只提了一条意见：

> 镜头再晚半秒穿过玻璃。我想看那两滴雨先汇到一起。

第一遍拍的时候，哪两滴雨滑落合流，生成器大可以当成随机细节自己决定。导演说出“那两滴”的瞬间，性质就变了：下一版系统得认出并找回它们，沿用原来的运动轨迹，让相机精确晚到半秒；窗上的室内倒影、焦点的呼吸变化和透过水滴折射出的那一小块天空，也得顺着新机位重新算对。

第一版里偶然出现的一处细节，就这样成了下一版必须跨时空保留的事实。

**第一遍，给我一场雨。第二遍，我要刚才那两滴。**

---

## References

**[1]** OpenAI. “Introducing GPT-6.3 Astra.” 2026年12月. 关于视频理解、场景推理与代码执行能力的介绍。 [原文](https://openai.com/index/introducing-gpt-6-3-astra/)

**[2]** Thomas Ricouard. “Vesper House.” OpenAI Showcase. 关于通过 Blender 构建场景、渲染预览并迭代修改的案例。 [原文](https://developers.openai.com/showcase/vesper-house)

**[3]** Fu-Yun Wang. “LLM 都会画画了，还需要训练视觉生成模型吗？” [原文](https://g-u-n.github.io/blogs/visual-generation.html)

**[4]** NVIDIA. “CUDA C++ Best Practices Guide.” [文档](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html)

**[5]** Kajiya. “The Rendering Equation.” SIGGRAPH 1986. [原文](https://www.cs.princeton.edu/courses/archive/fall03/cs526/papers/kajiya86.pdf)

**[6]** Qihang Cao, Haozhe Liu, et al. “Can LLMs Replace Video Diffusion Models?” NVIDIA Sana team. [原文](https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/) · [Last Train](https://nvlabs.github.io/Sana/Can-LLMs-Replace-Video-Diffusion/#script-to-film)

**[7]** Liu et al. “Flow-GRPO: Training Flow Matching Models via Online RL.” 2025. [论文](https://arxiv.org/abs/2505.05470)

**[8]** Eloi Alonso et al. “Diffusion for World Modeling: Visual Details Matter in Atari.” NeurIPS 2024. [论文](https://arxiv.org/abs/2405.12399)

**[9]** Cai, You, Zhang, Xue. “DA-VAE: Plug-in Latent Compression for Diffusion via Detail Alignment.” CVPR 2026. [论文](https://arxiv.org/abs/2603.22125) · [Project Page](https://caixin98.github.io/davae/) · [Table 4](https://arxiv.org/html/2603.22125v1#S4.T4)

**[10]** Bardes et al. “V-JEPA: Revisiting Feature Prediction for Learning Visual Representations from Video.” 2024. [论文](https://arxiv.org/abs/2404.08471)

**[11]** Jialin Song, Yuxin Chen, Yisong Yue. “A General Framework for Multi-fidelity Bayesian Optimization with Gaussian Processes.” AISTATS 2019. [论文](https://proceedings.mlr.press/v89/song19b.html) · [Algorithm 2](https://proceedings.mlr.press/v89/song19b/song19b.pdf#page=5)

**[12]** 一直吃吃吃可以到达AGI吗。[从压缩即理解看Code与Diffusion](https://www.xiaohongshu.com/explore/6b279cc900000000130085ff)。小红书，2026 年 12 月 20 日。
