A netlist describes connections between cells. Liberty libraries supply cell timing data, and SDC files define timing constraints. OpenSTA reads these inputs and produces timing reports through Tcl commands.

The 2.0.0 notes describe the `-no_output_delay` option of `check_timing`. It checks for missing delay constraints on output ports so designers can review the constraints before interpreting timing results.
