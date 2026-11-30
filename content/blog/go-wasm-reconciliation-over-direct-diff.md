---
title: "Why gowasm Reimplements React-Style Reconciliation Instead of Diffing the DOM Directly"
description: "What changed when gowasm moved DOM comparisons into Go and kept browser calls for updates."
date: 2025-04-15
minRead: 3
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

My first gowasm prototype treated the browser DOM as the previous render. For each update, it walked the existing nodes, read their attributes and children, and compared them with what the Go component wanted to display. It was straightforward to write. It also meant that even an update that changed a single attribute could make dozens of browser calls before applying the change.

## Reading the DOM from Go

A call such as `node.Get("textContent")` goes through Go’s `syscall/js` bridge to read a JavaScript property. Repeating that for attributes, children, and text creates work even when the values all match. The comparison is a good place to cut those calls because Go already knows what it rendered last time. [Go’s syscall/js package](https://pkg.go.dev/syscall/js)

The next version kept a Go tree with the previous tag names, attributes, children, and references to mounted DOM nodes. It compared the previous and next trees in Go, then applied the resulting patches through the bridge. For example, a tag change needs to replace the **mounted old node** with a newly rendered one.

```go
// This example covers replacing an already-mounted element.
func replaceNode(oldNode, nextNode *VNode) {
    replacement := render(nextNode)
    oldNode.domRef.Call("replaceWith", replacement)
    nextNode.domRef = replacement
}
```

A full reconciler also needs to preserve mounted references for reused nodes, handle text and attribute removal, and decide what happens when keyed children move. External code that edits the DOM under the renderer can also leave the Go tree out of sync.

## What I saw in the prototype

In my original comparison on a tree of roughly 200 nodes, a small local update went from about 40 ms in the direct-DOM prototype to under 3 ms in the version that compared Go trees. Both applied the same logical DOM changes. Those rough timings describe the whole update. They can’t tell you how much time each bridge call took.

Keeping a second tree made sense for gowasm because it already renders from a tree and the previous render gives it enough information to skip the comparison reads. For a UI that already knows exactly which element changed, going straight to that element can save both the tree and the walk.
