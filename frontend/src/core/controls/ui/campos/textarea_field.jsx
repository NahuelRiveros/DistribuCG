import { CAMPO_ESTADO, CAMPO_FORMA } from "../estilos.js";
const BASE = `mt-1 w-full px-3 py-2 outline-none transition duration-200 placeholder:text-gray-400 resize-none ${CAMPO_FORMA}`;
const STATE = CAMPO_ESTADO;

export default function TextareaField({
  label,
  name,
  error,
  helperText,
  disabled = false,
  readOnly = false,
  rows = 3,
  placeholder = "",
  className = "",
  value,
  onChange,
  register,
}) {
  const stateClass = error ? STATE.error
    : disabled ? STATE.disabled
    : readOnly ? STATE.readOnly
    : STATE.enabled;

  const registeredProps = register && name ? register(name) : {};

  return (
    <div className="group">
      {label && (
        <label htmlFor={name} className="block text-sm font-semibold text-gray-700">
          {label}
        </label>
      )}

      <textarea
        id={name}
        name={name}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        className={[BASE, stateClass, className].join(" ")}
        {...registeredProps}
        {...(value !== undefined ? { value } : {})}
        {...(onChange ? { onChange } : {})}
      />

      {error ? (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-gray-500">{helperText}</p>
      ) : null}
    </div>
  );
}
