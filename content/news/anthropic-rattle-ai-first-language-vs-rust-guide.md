---
title: "Anthropic's Rattle: An AI-First Systems Language Aiming to Outpace Rust"
seoTitle: "Anthropic Rattle vs Rust Guide"
description: "Anthropic open-sourced Rattle, a Rust-like systems language with AnTT proofs, targeting 10x faster debug builds and zero runtime bounds checks."
excerpt: "Anthropic's Rattle research preview pairs Rust-like syntax with AnTT proofs down to x86-64 bytes."
date: "2026-12-22"
category: "AI News"
type: "research"
importance: 75.0
tags: ["anthropic", "rattle", "rust", "formal-verification", "compilers"]
sources:
  - name: "GitHub - anthropics/rattle"
    url: "https://github.com/anthropics/rattle"
  - name: "The Register"
    url: "https://theregister.com/devops/2026/12/21/anthropics-ai-first-language-rattles-suspicious-programmers/5318058"
canonicalUrl: "https://pandascodingschool.com/news/anthropic-rattle-ai-first-language-vs-rust-guide"
faqs:
  - question: "Is Anthropic's Rattle faster than Rust?"
    answer: "Rattle targets 10x faster debug builds than Rust, <100ms incremental rebuilds, and faster binaries in checked hot paths (like Vec::at without runtime bounds checks or a verified zlib ~1.5x faster than libdeflate in preliminary tests). However, it only targets x86-64 Linux and is an unmaintained research preview rather than a full general-purpose replacement."
  - question: "Can I use Rattle in production to replace Rust?"
    answer: "No. Anthropic explicitly warns that Rattle is an unmaintained research preview, is not security-audited, has known soundness holes, lacks cross-platform support and glibc, and should not be used in production or on untrusted code."
  - question: "What is AnTT in Rattle?"
    answer: "AnTT is Anthropic's custom Cartesian cubical type theory proof assistant bundled with Rattle. Developers or AI agents write requires and ensures contracts in AnTT, which Rattle verifies down to an executable x86-64 Linux model."
---

## TL;DR

Anthropic released **Rattle** on GitHub (`anthropics/rattle`, Apache 2.0) as an unmaintained **research preview**: a Rust-like, dependently typed systems language paired with a custom proof assistant (**AnTT**) and an executable x86-64 Linux processor model. Rattle targets **10x faster debug builds than Rust**, **sub-100ms incremental rebuilds**, and **compile-time elimination of runtime safety checks**—alongside preliminary demos such as a verified `zlib` decompressor roughly **1.5x as fast as `libdeflate`**. It is explicitly not security-audited and is unsuitable for production today.

<img src="/assets/rattle/slide-1.png" alt="Anthropic's Rattle: Built to Outpace Rust?" className="mx-auto my-6 w-full max-w-md rounded-xl border border-border shadow-md" />

## What happened

In late December 2026, Anthropic published [anthropics/rattle](https://github.com/anthropics/rattle), sparking immediate debate across the systems programming community—covered by *The Register* under the headline *"Anthropic's AI-first language rattles suspicious programmers."*

Rather than pitching another human-oriented successor to C or Rust, Anthropic framed Rattle around a direct bet on AI coding agents: **when LLMs generate most software, unit tests and human code review stop scaling—so models should write both the code and a machine-checked proof of correctness.**

To back that thesis, the repository bundles three tightly coupled components:

1. **`rattle/`**: A low-level systems language following Rust's syntax, MIR, and Polonius-style borrow checker, compiled via a verified, self-hosted O3 backend competitive with LLVM O3.
2. **`antt/`**: A custom Cartesian cubical type theory proof assistant designed to parallelize and cache proof checking across large codebases.
3. **`x86-model/`**: An executable Lean model of x86-64 Linux processors complete enough to boot a four-core Linux kernel and run GCC, Python, nginx, Java with JIT, and Doom—allowing backend compiler proofs to extend down to emitted x86-64 machine bytes.

<img src="/assets/rattle/slide-3.png" alt="Key Facts: Rattle debug build goals, incremental rebuild speed, zlib benchmark, and research preview status" className="mx-auto my-6 w-full max-w-md rounded-xl border border-border shadow-md" />

## Rattle vs. Rust at a glance

| Feature | Rust | Anthropic Rattle (Research Preview) |
| --- | --- | --- |
| **Primary safety model** | Ownership, borrowing, runtime bounds checks | Borrow checking + `AnTT` formal `requires` / `ensures` proofs |
| **Array / `Vec` bounds checks** | Checked at runtime unless using `unsafe` | Proven by caller at compile time; zero runtime check in binary |
| **Verification scope** | Type & memory safety in source | End-to-end MIR → x86-64 Linux executable semantics |
| **Compile speed target** | Rich LLVM optimization pipeline | Goals: **10x faster debug builds** vs. Rust, **`<100ms` incremental** |
| **Target support** | Cross-platform (Linux, macOS, Windows, embedded) | **x86-64 Linux only**, no glibc (musl, Bazel monorepo) |
| **Production readiness** | Battle-tested ecosystem & registry | **Unmaintained preview**, not security audited, known holes |

## How Rattle removes runtime bounds checks

In Rust, safe indexing into a `Vec` checks `index < len` at runtime so out-of-bounds reads panic instead of corrupting memory. Rattle pushes that proof obligation onto the caller at compile time using `requires` and `ensures` contracts written in **AnTT**.

Here is the `Vec::at` example from Anthropic's `rattle` README:

```rust
#[total]
pub fn at(&self, index: usize) -> &T
    requires { index < length self.now }
    ensures { specs.IsAt self.now index result.now }
{
    unsafe { &*self.buffer.as_ptr().add(index) }
}
```

Because every caller must prove `index < length self.now` before the binary compiles, the emitted machine code performs pointer arithmetic with **no runtime bounds check**.

<img src="/assets/rattle/slide-4.png" alt="Rust Runtime Checks vs. Rattle Compile-Time Proofs" className="mx-auto my-6 w-full max-w-md rounded-xl border border-border shadow-md" />

In preliminary benchmarks included in the repository:

- A verified `zlib` implementation—matching a ~500-line specification across three implementations including proved inline AVX-512 assembly—decompresses whole files roughly **1.5x as fast as `libdeflate`**, the fastest unverified library tested.
- A verified ray tracer is proved from real-number rendering physics down to floating point, SIMD, and threads.
- `AnTT` checks over **230,000 theorems** ported from Lean's Mathlib, plus a 1.4 GB proof term translating a Lean proof of the Generalized Riemann Hypothesis (explicitly noted as not yet peer-reviewed).

<img src="/assets/rattle/slide-2.png" alt="Zero Runtime Bounds Checks: 1.5x faster preliminary verified zlib benchmark" className="mx-auto my-6 w-full max-w-md rounded-xl border border-border shadow-md" />

## Why programmers remain skeptical

Even developers impressed by the compiler engineering pushed back on calling Rattle a "Rust killer":

- **Unmaintained and unaudited:** Anthropic states upfront that Rattle is not maintained, accepts no contributions, and has known soundness holes.
- **Trusted gaps still exist:** Bootstrapping relies on an **unverified** `AnTT` binary (itself built with Rust's toolchain), the surface-syntax-to-MIR frontend is trusted (not yet formalized), C FFI contracts are taken as axioms, and stack/heap overflows or timing side channels are not ruled out.
- **Single-target lock-in:** Rattle only targets userspace x86-64 Linux without glibc, assumes a Bazel monorepo, and has no package registry.
- **Human legibility:** As *The Register* highlighted, syntax optimized for AI agents churning out `AnTT` proofs makes contracts harder for human engineers to read and review—raising questions about who owns software when humans can no longer audit the proofs easily.

<img src="/assets/rattle/slide-5.png" alt="Rattle Reality Check: 4 Key Takeaways" className="mx-auto my-6 w-full max-w-md rounded-xl border border-border shadow-md" />

## Why it matters for builders

- **Rust is not being replaced tomorrow:** Do not migrate production services to Rattle—it has no package ecosystem, cross-platform targets, or security guarantees.
- **Watch the verification-for-AI pattern:** The real signal is *architectural*: pairing AI coding agents (the repo ships two Agent Skills files for `rattle`/`antt`) with machine-checkable proof assistants to raise trust in generated systems code.
- **Compilation speed + proof caching:** Targeting `<100ms` incremental verified builds shows where formal-methods tooling is headed as AI agents iterate in tight edit-compile-verify loops.

## Our Take

Calling Rattle a "Rust replacement" misses the point—in fact, Rattle adopts Rust's syntax, borrow checker, and toolchain to bootstrap itself. What Anthropic actually demonstrated is a blueprint for **proof-carrying AI software**: letting models trade runtime checks for compile-time proofs when speed and correctness both matter. Until frontend semantics, FFI composition, human-readable contracts, and multi-target support mature, Rust remains untouched for real engineering work—but the `code + proof` workflow Rattle previews is worth paying attention to.

<img src="/assets/rattle/slide-6.png" alt="Key Architectural Takeaway on Anthropic's Rattle" className="mx-auto my-6 w-full max-w-md rounded-xl border border-border shadow-md" />

## FAQ

**Is Anthropic's Rattle faster than Rust?**
Rattle targets **10x faster debug builds** than Rust, `<100ms` incremental rebuilds, and faster binaries in checked hot paths (like `Vec::at` without runtime bounds checks or a verified `zlib` ~1.5x faster than `libdeflate` in preliminary tests). However, it only targets x86-64 Linux and is an unmaintained research preview rather than a full general-purpose replacement.

**Can I use Rattle in production to replace Rust?**
No. Anthropic explicitly warns that Rattle is an unmaintained research preview, is not security-audited, has known soundness holes, lacks cross-platform support and glibc, and should not be used in production or on untrusted code.

**What is AnTT in Rattle?**
AnTT is Anthropic's custom Cartesian cubical type theory proof assistant bundled with Rattle. Developers or AI agents write `requires` and `ensures` contracts in AnTT, which Rattle verifies down to an executable x86-64 Linux model.

## Sources

- [GitHub - anthropics/rattle](https://github.com/anthropics/rattle) (2026-12-22)
- [The Register: Anthropic's AI-first language rattles suspicious programmers](https://theregister.com/devops/2026/12/21/anthropics-ai-first-language-rattles-suspicious-programmers/5318058) (2026-12-21)
