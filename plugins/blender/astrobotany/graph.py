"""Writes node trees as sums: with these, the wind reads like the formula in AstrobotanyJS's src/motion.js instead of a page of links."""


class Value:
    """The output of a node, with arithmetic."""

    def __init__(self, tree, socket):
        self.tree, self.socket = tree, socket

    def _math(self, operation, *others):
        # Geometry and shader trees share this node.
        node = self.tree.nodes.new("ShaderNodeMath")
        node.operation = operation
        node.hide = True
        for i, v in enumerate((self, *others)):
            if isinstance(v, Value):
                self.tree.links.new(v.socket, node.inputs[i])
            else:
                node.inputs[i].default_value = v
        return Value(self.tree, node.outputs[0])

    def __add__(self, o): return self._math("ADD", o)
    def __sub__(self, o): return self._math("SUBTRACT", o)
    def __mul__(self, o): return self._math("MULTIPLY", o)
    def __truediv__(self, o): return self._math("DIVIDE", o)
    def __pow__(self, o): return self._math("POWER", o)
    def __neg__(self): return self._math("MULTIPLY", -1.0)
    def __rsub__(self, o): return (-self) + o
    __radd__, __rmul__ = __add__, __mul__

    def sin(self): return self._math("SINE")
    def cos(self): return self._math("COSINE")
    def fract(self): return self._math("FRACT")
    def larger(self, o): return self._math("MAXIMUM", o)
    def smooth(self, a, b):
        """0 below a, 1 above b, eased between."""
        x = ((self - a) / (b - a))._math("MAXIMUM", 0.0)._math("MINIMUM", 1.0)
        return x * x * (3.0 - 2.0 * x)


def mix(a, b, t):
    """a at 0, b at 1."""
    return (b - a) * t + a


def new_inputs(tree, sockets):
    """Adds inputs { name: (type, value, low, high) } to a node group and returns them as values, with the group's input node."""
    for name, (kind, value, low, high) in sockets.items():
        s = tree.interface.new_socket(name, in_out="INPUT", socket_type=kind)
        if value is not None:
            s.default_value = value
        if low is not None:
            s.min_value, s.max_value = low, high
    node = tree.nodes.new("NodeGroupInput")
    return node, {n: Value(tree, node.outputs[n]) for n in sockets}


def set_input(modifier, name, value):
    """Sets an input of a geometry nodes modifier by its name."""
    for item in modifier.node_group.interface.items_tree:
        if item.item_type == "SOCKET" and item.in_out == "INPUT" and item.name == name:
            inputs = getattr(getattr(modifier, "properties", None), "inputs", None)
            if inputs is not None and hasattr(inputs, item.identifier):
                getattr(inputs, item.identifier).value = value  # newer Blenders
            else:
                modifier[item.identifier] = value  # 4.2 to 5.1
            return
    raise KeyError(name)


def tidy(tree):
    """Lays nodes out in columns, inputs on the left, so a person can open the tree and follow it."""
    depth = {n: 0 for n in tree.nodes}
    for _ in range(len(tree.nodes)):
        moved = False
        for link in tree.links:
            if depth[link.to_node] < depth[link.from_node] + 1:
                depth[link.to_node], moved = depth[link.from_node] + 1, True
        if not moved:
            break
    rows = {}
    for n in tree.nodes:
        n.location = (depth[n] * 180, -60 * rows.get(depth[n], 0))
        rows[depth[n]] = rows.get(depth[n], 0) + 1
