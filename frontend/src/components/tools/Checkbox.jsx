// SVG transition inspired by SelfMadeSystem / Uiverse.
export default function Checkbox(props) {
 return <span className="animated-checkbox"><input {...props} type="checkbox"/><svg aria-hidden="true" viewBox="0 0 64 64"><path className="checkbox-path" d="M 12 12 H 52 V 52 H 12 V 12 H 52 V 52 H 12 V 12 L 32 36 L 56 8"/></svg></span>;
}
