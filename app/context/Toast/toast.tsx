"use client";

import { ReactNode, createContext, useContext, useRef, useState } from "react";
import styles from "./toast.module.css";

type TipoToast = "sucesso" | "alerta" | "erro";

interface ToastItem {
  id: number;
  mensagem: string;
  tipo: TipoToast;
}

interface ToastContextType {
  mostrarToast: (mensagem: string, tipo?: TipoToast, tempoMs?: number) => void;
}

interface ToastProps {
  children: ReactNode;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const Toast = ({ children }: ToastProps) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const contadorId = useRef(0); //Variavel recebe o ref de valor 0 pra nao ser null?

  const mostrarToast = (
    mensagem: string,
    tipo: TipoToast = "sucesso",
    tempoMs = 3000,
  ) => {
    if (!mensagem) return;

    const id = ++contadorId.current; //Soma um valor ++ igual no c? :D
    const novoToast: ToastItem = { id, mensagem, tipo }; //Cria um novo toast com idUnico somado

    setToasts((atual) => [...atual, novoToast]); //Agrega no state mantendo os ultimos

    setTimeout(() => {
      //Filtra para remocao, mantendo todos que sao de id diferente do atual
      setToasts((atual) => atual.filter((item) => item.id !== id));
    }, tempoMs);
  };

  return (
    <ToastContext.Provider value={{ mostrarToast }}>
      {children}

      {toasts.length > 0 && ( //Enquanto existir toasts, vao aparecer na tela
        <div className={styles.container}>
          {toasts.map((item) => (
            <div
              key={item.id}
              className={`${styles.toast} ${styles[item.tipo]}`}
            >
              {item.mensagem}
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast precisa estar dentro de Toast");
  return ctx;
};
