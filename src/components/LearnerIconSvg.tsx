import React from "react";
import { 
  Bird, 
  Feather, 
  Sun, 
  Trees, 
  Flower2, 
  Bug, 
  ShieldAlert, 
  Sparkles, 
  Eye, 
  Cat 
} from "lucide-react";

interface Props {
  iconId: string;
  className?: string;
}

export const LearnerIconSvg: React.FC<Props> = ({ iconId, className = "w-8 h-8" }) => {
  switch (iconId) {
    case "owl":
      return <Eye className={className} />;
    case "peacock":
      return <Feather className={className} />;
    case "elephant":
      return <ShieldAlert className={className} />;
    case "sparrow":
      return <Bird className={className} />;
    case "lotus":
      return <Flower2 className={className} />;
    case "tree":
      return <Trees className={className} />;
    case "sun":
      return <Sun className={className} />;
    case "deer":
      return <Sparkles className={className} />;
    case "butterfly":
      return <Bug className={className} />;
    case "tiger":
      return <Cat className={className} />;
    default:
      return <Bird className={className} />;
  }
};
