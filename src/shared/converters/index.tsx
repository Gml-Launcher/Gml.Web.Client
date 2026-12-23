import React, { ReactElement } from 'react';

import { GameLoaderOption, GameLoaderType } from '@/shared/api/contracts';
import vanilla from '@/assets/logos/minecraft.png';
import forge from '@/assets/logos/forge.png';
import fabric from '@/assets/logos/fabric.png';
import liteLoader from '@/assets/logos/liteloader.png';
import neoForge from '@/assets/logos/neoforge.png';
import quilt from '@/assets/logos/quilt.png';

export const convertGameLoaderImage = (loader: GameLoaderOption) => {
  const converter: Record<GameLoaderOption, ReactElement> = {
    [GameLoaderOption.VANILLA]: <img src={vanilla} alt="Minecraft" width={24} height={24}/>,
    [GameLoaderOption.FORGE]: <img src={forge} alt="Forge" width={24} height={24}/>,
    [GameLoaderOption.FABRIC]: <img src={fabric} alt="Fabric" width={24} height={24}/>,
    [GameLoaderOption.NEOFORGE]: <img src={neoForge} alt="NeoForge" width={18} height={18}/>,
    [GameLoaderOption.QUILT]: <img src={quilt} alt="Quilt" width={18} height={18}/>,
    [GameLoaderOption.LITELOADER]: (
      <img src={liteLoader} alt="Liteloader" width={24} height={24}/>
    ),
  };

  return converter[loader];
};

export const convertApiGameLoaderImage = (loader: GameLoaderType) => {
  const converter: Record<GameLoaderType, ReactElement> = {
    [GameLoaderType.VANILLA]: (
      <img src={vanilla} alt="Minecraft" className="min-w-4" width={24} height={24}/>
    ),
    [GameLoaderType.FORGE]: (
      <img src={forge} alt="Forge" className="min-w-6" width={24} height={24}/>
    ),
    [GameLoaderType.FABRIC]: (
      <img src={fabric} alt="Fabric" className="min-w-4" width={24} height={24}/>
    ),
    [GameLoaderType.NEOFORGE]: (
      <img src={neoForge} alt="NeoForge" className="min-w-4" width={18} height={18}/>
    ),
    [GameLoaderType.QUILT]: (
      <img src={quilt} alt="Quilt" className="min-w-4" width={18} height={18}/>
    ),
    [GameLoaderType.LITELOADER]: (
      <img src={liteLoader} alt="Liteloader" className="min-w-4" width={24} height={24}/>
    ),
  };

  return converter[loader];
};


export const convertApiGameLoaderName = (loader: GameLoaderType) => {
  const converter: Record<GameLoaderType, string> = {
    [GameLoaderType.VANILLA]: 'Minecraft',
    [GameLoaderType.FORGE]: 'Forge',
    [GameLoaderType.FABRIC]: 'Fabric',
    [GameLoaderType.NEOFORGE]: 'NeoForge',
    [GameLoaderType.QUILT]: 'Quilt',
    [GameLoaderType.LITELOADER]: 'Liteloader',
  };

  return converter[loader];
};
