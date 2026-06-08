export default function Button({
  children,
  variant = "default", // default | primary | danger | ghost
  size, // "xl" | undefined
  block = false,
  className = "",
  ...rest
}) {
  const classes = [
    "btn",
    variant === "primary" ? "btn-primary" : "",
    variant === "danger" ? "btn-danger" : "",
    variant === "ghost" ? "btn-ghost" : "",
    size === "xl" ? "btn-xl" : "",
    block ? "btn-block" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
