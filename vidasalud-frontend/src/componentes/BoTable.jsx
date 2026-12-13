export default function BoTable({ columnas, children, className = "" }) {
  return (
    <div className={`bo-table-wrapper ${className}`.trim()}>
      <table className="bo-table">
        <thead>
          <tr>
            {columnas.map((c) => {
              const th = typeof c === "string" ? { texto: c } : c;
              return <th key={th.texto} className={th.clase || ""}>{th.texto}</th>;
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}